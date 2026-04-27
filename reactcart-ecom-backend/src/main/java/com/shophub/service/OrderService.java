package com.shophub.service;

import com.shophub.dto.OrderRequest;
import com.shophub.model.Order;
import com.shophub.model.OrderItem;
import com.shophub.model.Product;
import com.shophub.model.User;
import com.shophub.repository.OrderRepository;
import com.shophub.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Transactional
    public Order createOrder(OrderRequest request, User user) {
        Order order = new Order();

        // Set user info
        if (user != null) {
            order.setUser(user);
            order.setUserName(user.getName());
            order.setUserEmail(user.getEmail());
            order.setGuestOrder(false);
        } else {
            // Guest checkout
            order.setUserName(request.getFirstName() + " " + request.getLastName());
            order.setUserEmail(request.getEmail());
            order.setGuestOrder(true);
        }

        // Set order details
        order.setFirstName(request.getFirstName());
        order.setLastName(request.getLastName());
        order.setPhone(request.getPhone());
        order.setAddress(request.getAddress());
        order.setDistrict(request.getDistrict());
        order.setPaymentMethod(request.getPaymentMethod());
        order.setDeliveryMethod(request.getDeliveryMethod());
        order.setDeliveryCharge(request.getDeliveryCharge());
        order.setComment(request.getComment());
        order.setStatus("pending");

        // Calculate total and create order items
        List<OrderItem> orderItems = new ArrayList<>();
        double total = 0;

        for (var itemRequest : request.getItems()) {
            Product product = productRepository.findById(itemRequest.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            String requestedSize = itemRequest.getSize();
            if (requestedSize != null) {
                requestedSize = requestedSize.trim();
                if (requestedSize.isEmpty()) requestedSize = null;
            }

            boolean hasSizeStock = product.getSizeStock() != null && !product.getSizeStock().isEmpty();

            // ✅ CHECK STOCK AVAILABILITY BEFORE CREATING ORDER
            if (hasSizeStock && requestedSize != null) {
                Map<String, Integer> sizeStock = product.getSizeStock();
                Integer availableForSize = sizeStock.get(requestedSize);
                if (availableForSize == null) {
                    throw new RuntimeException("Selected size is not available for product: " + product.getName());
                }
                if (availableForSize < itemRequest.getQuantity()) {
                    throw new RuntimeException(
                            "Insufficient stock for product: " + product.getName() +
                                    " (Size: " + requestedSize + "). Available: " + availableForSize +
                                    ", Requested: " + itemRequest.getQuantity()
                    );
                }
            } else {
                if (product.getStock() < itemRequest.getQuantity()) {
                    throw new RuntimeException("Insufficient stock for product: " + product.getName() +
                            ". Available: " + product.getStock() +
                            ", Requested: " + itemRequest.getQuantity());
                }
            }

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setQuantity(itemRequest.getQuantity());
            orderItem.setPrice(product.getPrice());
            orderItem.setSize(requestedSize);

            // ✅ Store product details for order history (if those fields exist in OrderItem)
            orderItem.setProductName(product.getName());
            orderItem.setProductImage(product.getImage());
            orderItem.setProductDescription(product.getDescription());

            orderItems.add(orderItem);
            total += product.getPrice() * itemRequest.getQuantity();

            // ✅ RESERVE STOCK IMMEDIATELY WHEN ORDER IS PLACED
            if (hasSizeStock && requestedSize != null) {
                Map<String, Integer> sizeStock = product.getSizeStock();
                Integer availableForSize = sizeStock.get(requestedSize);
                if (availableForSize == null) {
                    throw new RuntimeException("Selected size is not available for product: " + product.getName());
                }
                sizeStock.put(requestedSize, availableForSize - itemRequest.getQuantity());
                product.setSizeStock(sizeStock);
                product.setStock(product.getTotalSizeStock());
                product.setInStock(product.getStock() != null && product.getStock() > 0);
            } else {
                product.setStock(product.getStock() - itemRequest.getQuantity());
                product.setInStock(product.getStock() > 0);
            }
            productRepository.save(product);
        }

        order.setItems(orderItems);
        order.setTotal(total + (request.getDeliveryCharge() != null ? request.getDeliveryCharge() : 0));

        return orderRepository.save(order);
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<Order> getUserOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Order getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status) {
        Order order = getOrderById(id);
        String oldStatus = order.getStatus();

        // ✅ RESTORE STOCK IF ORDER IS CANCELLED
        // Only restore stock if transitioning TO cancelled status
        if ("cancelled".equalsIgnoreCase(status) && !"cancelled".equalsIgnoreCase(oldStatus)) {
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();

                boolean hasSizeStock = product.getSizeStock() != null && !product.getSizeStock().isEmpty();
                String itemSize = item.getSize();
                if (itemSize != null) {
                    itemSize = itemSize.trim();
                    if (itemSize.isEmpty()) itemSize = null;
                }

                if (hasSizeStock && itemSize != null) {
                    Map<String, Integer> sizeStock = product.getSizeStock();
                    Integer availableForSize = sizeStock.get(itemSize);
                    if (availableForSize == null) {
                        availableForSize = 0;
                    }
                    sizeStock.put(itemSize, availableForSize + item.getQuantity());
                    product.setSizeStock(sizeStock);
                    product.setStock(product.getTotalSizeStock());
                    product.setInStock(product.getStock() != null && product.getStock() > 0);
                } else {
                    // Restore the quantity back to stock
                    product.setStock(product.getStock() + item.getQuantity());
                    product.setInStock(product.getStock() > 0);
                }

                productRepository.save(product);
            }
        }

        // ✅ NO STOCK CHANGE for other status updates (processing, shipped, delivered)
        // Stock was already reserved when order was created

        order.setStatus(status);
        return orderRepository.save(order);
    }
}
