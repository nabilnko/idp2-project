import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/public/PublicLayout';
import { useProducts } from '../../contexts/ProductsContext';
import { useOrders } from '../../contexts/OrdersContext';
import ReviewList from '../../components/common/ReviewList';
import ReviewForm from '../../components/common/ReviewForm';
import '../customer/ProductDetail.css';

const REVIEWS_API_URL = 'http://localhost:8080/api/reviews';

const renderStars = (rating) => {
  const safeRating = Number.isFinite(rating) ? rating : 0;
  const rounded = Math.round(safeRating * 2) / 2;
  const fullStars = Math.floor(rounded);
  const hasHalfStar = rounded - fullStars === 0.5;

  return [1, 2, 3, 4, 5].map((star) => {
    let starClass = 'empty';
    if (star <= fullStars) starClass = 'full';
    else if (star === fullStars + 1 && hasHalfStar) starClass = 'half';

    return (
      <span key={star} className={`star ${starClass}`}>
        ★
      </span>
    );
  });
};

const PublicProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useProducts();
  const { addToCart } = useOrders();
  
  const product = products.find(p => p.id === parseInt(id));
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [reviewRefresh, setReviewRefresh] = useState(0);
  const [ratingSummary, setRatingSummary] = useState({ average: 0, count: 0 });

  const handleReviewSubmitted = () => {
    setReviewRefresh(prev => prev + 1);
  };

  useEffect(() => {
    if (!product) return;
    let cancelled = false;

    const fetchRatingSummary = async () => {
      try {
        const response = await axios.get(`${REVIEWS_API_URL}/product/${product.id}`);
        const reviews = Array.isArray(response.data) ? response.data : [];
        const count = reviews.length;
        const sum = reviews.reduce((acc, review) => acc + (Number(review.rating) || 0), 0);
        const average = count > 0 ? sum / count : 0;
        if (!cancelled) setRatingSummary({ average, count });
      } catch (error) {
        const fallbackAverage = Number(product.rating) || 0;
        if (!cancelled) setRatingSummary({ average: fallbackAverage, count: 0 });
      }
    };

    fetchRatingSummary();
    return () => {
      cancelled = true;
    };
  }, [product, reviewRefresh]);

  if (!product) {
    return (
      <PublicLayout>
        <div style={{ padding: '100px', textAlign: 'center' }}>
          <h2>Product not found</h2>
          <button onClick={() => navigate('/shop')}>Back to Shop</button>
        </div>
      </PublicLayout>
    );
  }

  const allImages = [];
  if (product.image) {
    const mainImageUrl = product.image.startsWith('http') 
      ? product.image 
      : `http://localhost:8080${product.image}`;
    allImages.push(mainImageUrl);
  }
  
  if (product.additionalImages && product.additionalImages.length > 0) {
    product.additionalImages.forEach(img => {
      const imageUrl = img.startsWith('http') 
        ? img 
        : `http://localhost:8080${img}`;
      allImages.push(imageUrl);
    });
  }

  if (allImages.length === 0) {
    allImages.push('https://via.placeholder.com/500x500?text=No+Image');
  }

  const sizeStock = product.sizeStock && typeof product.sizeStock === 'object' && !Array.isArray(product.sizeStock)
    ? product.sizeStock
    : null;
  const sizeOptions = sizeStock ? Object.keys(sizeStock) : [];
  const hasSizes = sizeOptions.length > 0;
  const normalizedSelectedSize = (selectedSize || '').trim();
  const selectedSizeKey = normalizedSelectedSize.length ? normalizedSelectedSize : null;
  const selectedSizeAvailable = hasSizes && selectedSizeKey != null
    ? Number(sizeStock[selectedSizeKey])
    : null;

  const maxStock = hasSizes
    ? (selectedSizeAvailable != null && Number.isFinite(selectedSizeAvailable) ? selectedSizeAvailable : 0)
    : (Number.isFinite(Number(product.stock)) ? Number(product.stock) : null);

  const canOrder = product.inStock && (!hasSizes || (selectedSizeKey != null && maxStock > 0));

  const clampQty = (next) => {
    const n = parseInt(next, 10);
    const safe = Number.isFinite(n) ? n : 1;
    const minApplied = Math.max(1, safe);
    if (maxStock != null && maxStock > 0) return Math.min(maxStock, minApplied);
    return minApplied;
  };

  const warnIfExceedsStock = (attemptedQty) => {
    if (maxStock == null) return;
    if (maxStock <= 0) {
      alert(hasSizes ? 'This size is out of stock.' : 'This product is out of stock.');
      return;
    }
    if (attemptedQty > maxStock) {
      const suffix = hasSizes && selectedSizeKey ? ` for size ${selectedSizeKey}` : '';
      alert(`You are trying to order ${attemptedQty}${suffix}, but only ${maxStock} unit(s) are available.`);
    }
  };

  const handleAddToCart = () => {
    const ok = addToCart(product, quantity, selectedSizeKey);
    if (ok) {
      alert(`${quantity} ${product.name}(s) added to cart!`);
    }
  };

  const handleBuyNow = () => {
    const ok = addToCart(product, quantity, selectedSizeKey);
    if (ok) {
      navigate('/cart');
    }
  };

  return (
    <PublicLayout>
      <div className="product-detail-page">
        <div className="breadcrumb-detail">
          <a href="/">Home</a>
          <span>›</span>
          <a href="/shop">Products</a>
          <span>›</span>
          <span>{product.category}</span>
          <span>›</span>
          <span>{product.name}</span>
        </div>

        <div className="product-detail-container">
          <div className="product-images-section">
            <div className="main-image">
              <div className="image-display">
                <img 
                  src={allImages[selectedImageIndex]}
                  alt={product.name}
                  style={{ 
                    width: '100%', 
                    maxHeight: '500px', 
                    objectFit: 'contain'
                  }}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/500x500?text=No+Image';
                  }}
                />
              </div>
              {product.badge && (
                <span className={`detail-badge ${product.badge.toLowerCase().replace(' ', '-')}`}>
                  {product.badge}
                </span>
              )}
            </div>
            
            {allImages.length > 1 && (
              <div className="thumbnail-images">
                {allImages.map((image, index) => (
                  <button
                    key={index}
                    className={`thumbnail ${selectedImageIndex === index ? 'active' : ''}`}
                    onClick={() => setSelectedImageIndex(index)}
                  >
                    <img 
                      src={image}
                      alt={`View ${index + 1}`}
                      style={{ 
                        width: '60px', 
                        height: '60px', 
                        objectFit: 'cover', 
                        borderRadius: '4px' 
                      }}
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/60x60?text=Error';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info-section">
            <h1 className="product-title-detail">{product.name}</h1>
            
            <div className="product-meta-detail">
              <div className="rating-detail">
                <span className="stars-detail">{renderStars(ratingSummary.average)}</span>
                <span className="rating-count-detail">({ratingSummary.average.toFixed(1)})</span>
              </div>
              <div className="stock-status">
                <span className={product.inStock ? 'in-stock' : 'out-stock'}>
                  {product.inStock ? '✓ In Stock' : '✗ Out of Stock'}
                </span>
              </div>
              <div className="product-code">Product Code: #{product.id}</div>
            </div>

            <div className="price-section-detail">
              <span className="current-price-detail">৳{product.price.toFixed(2)}</span>
              {product.originalPrice && (
                <>
                  <span className="original-price-detail">৳{product.originalPrice.toFixed(2)}</span>
                  <span className="discount-percent">
                    {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            <div className="key-features-box">
              <h3>Key Features</h3>
              <ul>
                <li>Category: {product.category}</li>
                <li>Premium Quality Product</li>
                <li>Available Stock: {hasSizes && selectedSizeKey ? maxStock : product.stock} units</li>
                <li>Fast Delivery Available</li>
                <li>Easy Return Policy</li>
              </ul>
            </div>

            <div className="detail-row">
              <span className="detail-label">Category:</span>
              <span className="detail-value">{product.category}</span>
            </div>

            {hasSizes && (
              <div className="detail-row">
                <span className="detail-label">Size:</span>
                <span className="detail-value">
                  <select
                    value={selectedSize}
                    onChange={(e) => {
                      setSelectedSize(e.target.value);
                      setQuantity(1);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #e5e7eb',
                      minWidth: '220px'
                    }}
                  >
                    <option value="">Select a size</option>
                    {sizeOptions.map((size) => {
                      const available = Number(sizeStock[size]);
                      const disabled = !Number.isFinite(available) || available <= 0;
                      return (
                        <option key={size} value={size} disabled={disabled}>
                          {size}{disabled ? ' (Out of stock)' : ''}
                        </option>
                      );
                    })}
                  </select>
                  {selectedSizeKey && (
                    <span style={{ marginLeft: '12px', color: '#6b7280' }}>
                      Available: <strong>{maxStock}</strong>
                    </span>
                  )}
                </span>
              </div>
            )}

            <div className="quantity-section-detail">
              <span className="detail-label">Quantity:</span>
              <div className="quantity-controls-detail">
                <button onClick={() => setQuantity(clampQty(quantity - 1))} disabled={!canOrder || quantity <= 1}>-</button>
                <input
                  type="number"
                  value={quantity}
                  min={1}
                  max={maxStock != null && maxStock > 0 ? maxStock : undefined}
                  onChange={(e) => {
                    const attempted = parseInt(e.target.value, 10);
                    if (Number.isFinite(attempted)) warnIfExceedsStock(attempted);
                    setQuantity(clampQty(e.target.value));
                  }}
                  disabled={!canOrder}
                />
                <button
                  onClick={() => {
                    const attempted = quantity + 1;
                    warnIfExceedsStock(attempted);
                    setQuantity(clampQty(attempted));
                  }}
                  disabled={!canOrder}
                >
                  +
                </button>
              </div>
            </div>

            <div className="action-buttons-detail">
              <button className="btn-buy-now" onClick={handleBuyNow} disabled={!canOrder}>
                Buy Now
              </button>
              <button className="btn-add-cart-detail" onClick={handleAddToCart} disabled={!canOrder}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-8 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Add to Cart
              </button>
            </div>

              product={product}
              selectedSize={selectedSizeKey}
              quantity={quantity}
            />

            <div className="payment-delivery-info">
              <div className="info-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M13 16V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" stroke="#3b82f6" strokeWidth="2"/>
                  <circle cx="6.5" cy="17.5" r="2.5" stroke="#3b82f6" strokeWidth="2"/>
                  <circle cx="17.5" cy="17.5" r="2.5" stroke="#3b82f6" strokeWidth="2"/>
                </svg>
                <div>
                  <h4>Free Delivery</h4>
                  <p>On orders over ৳1000</p>
                </div>
              </div>
              <div className="info-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#10b981" strokeWidth="2"/>
                </svg>
                <div>
                  <h4>Quality Guarantee</h4>
                  <p>100% Original Product</p>
                </div>
              </div>
              <div className="info-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" stroke="#f59e0b" strokeWidth="2"/>
                </svg>
                <div>
                  <h4>Easy Returns</h4>
                  <p>30-day return policy</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="product-description-section">
          <h2>Product Description</h2>
          <div className="description-content">
            <p>{product.description}</p>
            <p>This premium {product.name} is designed for ultimate comfort and style. Perfect for everyday use.</p>
            
            <h3>Specifications:</h3>
            <table className="specs-table">
              <tbody>
                <tr><td>Product Name</td><td>{product.name}</td></tr>
                <tr><td>Category</td><td>{product.category}</td></tr>
                <tr><td>Stock</td><td>{product.stock} units available</td></tr>
                <tr><td>Rating</td><td>{ratingSummary.average.toFixed(1)} ({ratingSummary.count} {ratingSummary.count === 1 ? 'review' : 'reviews'})</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ✅ REVIEWS SECTION - NEW */}
        <ReviewList 
          productId={product.id} 
          key={reviewRefresh}
        />

        {/* ✅ REVIEW FORM - NEW */}
        <ReviewForm 
          productId={product.id}
          onReviewSubmitted={handleReviewSubmitted}
        />
      </div>
    </PublicLayout>
  );
};

export default PublicProductDetail;
