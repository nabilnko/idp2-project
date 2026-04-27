package com.shophub.controller;

import com.shophub.model.Product;
import com.shophub.service.ImageUploadService;
import com.shophub.service.ProductService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "http://localhost:3000")
public class ProductController {

    @Autowired
    private ProductService productService;

    @Autowired
    private ImageUploadService imageUploadService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Map<String, Integer> parseSizeStockJson(String json) {
        if (json == null || json.trim().isEmpty()) return null;
        try {
            Map<String, Integer> raw = objectMapper.readValue(json, new TypeReference<Map<String, Integer>>() {});
            if (raw == null || raw.isEmpty()) return null;

            Map<String, Integer> cleaned = new LinkedHashMap<>();
            for (Map.Entry<String, Integer> entry : raw.entrySet()) {
                String size = entry.getKey() == null ? "" : entry.getKey().trim();
                if (size.isEmpty()) continue;
                Integer qty = entry.getValue();
                if (qty == null) qty = 0;
                if (qty < 0) {
                    throw new IllegalArgumentException("Size stock cannot be negative for size: " + size);
                }
                cleaned.put(size, qty);
            }

            return cleaned.isEmpty() ? null : cleaned;
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid sizeStock JSON. Expected object like {\"S\":10,\"M\":5}");
        }
    }

    @GetMapping
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PostMapping
    public ResponseEntity<?> createProduct(
            @RequestParam("name") String name,
            @RequestParam("description") String description,
            @RequestParam("price") Double price,
            @RequestParam(value = "originalPrice", required = false) Double originalPrice,
            @RequestParam("category") String category,
            @RequestParam("stock") Integer stock,
            @RequestParam(value = "sizeStock", required = false) String sizeStock,
            @RequestParam(value = "badge", required = false) String badge,
            @RequestParam(value = "rating", defaultValue = "4.5") Double rating,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile,
            @RequestParam(value = "imageUrl", required = false) String imageUrl,
            @RequestParam(value = "additionalImageFiles", required = false) MultipartFile[] additionalImageFiles,
            @RequestParam(value = "additionalImageUrls", required = false) List<String> additionalImageUrls
    ) {
        try {
            Product product = new Product();
            product.setName(name);
            product.setDescription(description);
            product.setPrice(price);
            product.setOriginalPrice(originalPrice);
            product.setCategory(category);
            Map<String, Integer> parsedSizeStock = parseSizeStockJson(sizeStock);
            if (parsedSizeStock != null) {
                product.setSizeStock(parsedSizeStock);
                product.setStock(product.getTotalSizeStock());
            } else {
                product.setStock(stock);
            }
            product.setBadge(badge);
            product.setRating(rating);
            product.setInStock(product.getStock() != null && product.getStock() > 0);

            // Handle main image
            if (imageFile != null && !imageFile.isEmpty()) {
                String imageUrlPath = imageUploadService.uploadImage(imageFile);
                product.setImage(imageUrlPath);
            } else if (imageUrl != null && !imageUrl.trim().isEmpty()) {
                product.setImage(imageUrl);
            } else {
                product.setImage("https://via.placeholder.com/300x300?text=No+Image");
            }

            // Handle additional images
            List<String> additionalImages = new ArrayList<>();

            // Upload additional files
            if (additionalImageFiles != null) {
                for (MultipartFile file : additionalImageFiles) {
                    if (file != null && !file.isEmpty()) {
                        String uploadedUrl = imageUploadService.uploadImage(file);
                        additionalImages.add(uploadedUrl);
                    }
                }
            }

            // Add additional URLs
            if (additionalImageUrls != null) {
                for (String url : additionalImageUrls) {
                    if (url != null && !url.trim().isEmpty()) {
                        additionalImages.add(url);
                    }
                }
            }

            product.setAdditionalImages(additionalImages);

            Product savedProduct = productService.createProduct(product);
            return ResponseEntity.ok(savedProduct);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProduct(
            @PathVariable Long id,
            @RequestParam("name") String name,
            @RequestParam("description") String description,
            @RequestParam("price") Double price,
            @RequestParam(value = "originalPrice", required = false) Double originalPrice,
            @RequestParam("category") String category,
            @RequestParam("stock") Integer stock,
            @RequestParam(value = "sizeStock", required = false) String sizeStock,
            @RequestParam(value = "badge", required = false) String badge,
            @RequestParam(value = "rating", defaultValue = "4.5") Double rating,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile,
            @RequestParam(value = "imageUrl", required = false) String imageUrl,
            @RequestParam(value = "keepExistingImage", defaultValue = "false") Boolean keepExistingImage,
            @RequestParam(value = "additionalImageFiles", required = false) MultipartFile[] additionalImageFiles,
            @RequestParam(value = "additionalImageUrls", required = false) List<String> additionalImageUrls,
            @RequestParam(value = "existingAdditionalImages", required = false) List<String> existingAdditionalImages
    ) {
        try {
            Product existingProduct = productService.getProductById(id);

            existingProduct.setName(name);
            existingProduct.setDescription(description);
            existingProduct.setPrice(price);
            existingProduct.setOriginalPrice(originalPrice);
            existingProduct.setCategory(category);
            Map<String, Integer> parsedSizeStock = parseSizeStockJson(sizeStock);
            if (sizeStock != null) {
                // If sizeStock is provided and non-empty, stock is derived from sizes.
                if (parsedSizeStock != null) {
                    existingProduct.setSizeStock(parsedSizeStock);
                    existingProduct.setStock(existingProduct.getTotalSizeStock());
                } else {
                    // Explicit clear of size-wise stock: fall back to normal stock field.
                    existingProduct.setSizeStock(new LinkedHashMap<>());
                    existingProduct.setStock(stock);
                }
            } else {
                // Legacy update - no sizeStock param included.
                existingProduct.setStock(stock);
            }
            existingProduct.setBadge(badge);
            existingProduct.setRating(rating);
            existingProduct.setInStock(existingProduct.getStock() != null && existingProduct.getStock() > 0);

            // Handle main image update
            if (imageFile != null && !imageFile.isEmpty()) {
                if (existingProduct.getImage() != null && existingProduct.getImage().startsWith("/uploads/")) {
                    imageUploadService.deleteImage(existingProduct.getImage());
                }
                String imageUrlPath = imageUploadService.uploadImage(imageFile);
                existingProduct.setImage(imageUrlPath);
            } else if (imageUrl != null && !imageUrl.trim().isEmpty()) {
                if (existingProduct.getImage() != null && existingProduct.getImage().startsWith("/uploads/")) {
                    imageUploadService.deleteImage(existingProduct.getImage());
                }
                existingProduct.setImage(imageUrl);
            } else if (!keepExistingImage) {
                existingProduct.setImage("https://via.placeholder.com/300x300?text=No+Image");
            }

            // Handle additional images
            List<String> updatedAdditionalImages = new ArrayList<>();

            // Keep existing images that weren't deleted
            if (existingAdditionalImages != null) {
                updatedAdditionalImages.addAll(existingAdditionalImages);
            }

            // Upload new files
            if (additionalImageFiles != null) {
                for (MultipartFile file : additionalImageFiles) {
                    if (file != null && !file.isEmpty()) {
                        String uploadedUrl = imageUploadService.uploadImage(file);
                        updatedAdditionalImages.add(uploadedUrl);
                    }
                }
            }

            // Add new URLs
            if (additionalImageUrls != null) {
                for (String url : additionalImageUrls) {
                    if (url != null && !url.trim().isEmpty()) {
                        updatedAdditionalImages.add(url);
                    }
                }
            }

            existingProduct.setAdditionalImages(updatedAdditionalImages);

            Product updatedProduct = productService.updateProduct(id, existingProduct);
            return ResponseEntity.ok(updatedProduct);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        try {
            Product product = productService.getProductById(id);

            // Delete main image
            if (product.getImage() != null && product.getImage().startsWith("/uploads/")) {
                imageUploadService.deleteImage(product.getImage());
            }

            // Delete additional images
            if (product.getAdditionalImages() != null) {
                for (String imageUrl : product.getAdditionalImages()) {
                    if (imageUrl.startsWith("/uploads/")) {
                        imageUploadService.deleteImage(imageUrl);
                    }
                }
            }

            productService.deleteProduct(id);
            return ResponseEntity.ok("Product deleted successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }
}
