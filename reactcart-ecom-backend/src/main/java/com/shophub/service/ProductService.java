package com.shophub.service;

import com.shophub.model.Product;
import com.shophub.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
    }

    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByCategory(category);
    }

    public List<Product> searchProducts(String keyword) {
        return productRepository.findByNameContainingIgnoreCase(keyword);
    }

    public Product createProduct(Product product) {
        syncStockFromSizesIfPresent(product);
        return productRepository.save(product);
    }

    public Product updateProduct(Long id, Product productDetails) {
        Product product = getProductById(id);

        product.setName(productDetails.getName());
        product.setDescription(productDetails.getDescription());
        product.setPrice(productDetails.getPrice());
        product.setOriginalPrice(productDetails.getOriginalPrice());
        product.setCategory(productDetails.getCategory());
        product.setStock(productDetails.getStock());
        product.setImage(productDetails.getImage());
        product.setBadge(productDetails.getBadge());
        product.setSizeStock(productDetails.getSizeStock());

        syncStockFromSizesIfPresent(product);

        return productRepository.save(product);
    }

    private void syncStockFromSizesIfPresent(Product product) {
        if (product == null) return;

        if (product.getSizeStock() != null && !product.getSizeStock().isEmpty()) {
            int total = product.getTotalSizeStock();
            product.setStock(total);
            product.setInStock(total > 0);
        } else {
            Integer stock = product.getStock();
            product.setInStock(stock != null && stock > 0);
        }
    }

    public void deleteProduct(Long id) {
        Product product = getProductById(id);
        productRepository.delete(product);
    }

    public List<Product> getSaleProducts() {
        return productRepository.findByBadge("SALE");
    }
}
