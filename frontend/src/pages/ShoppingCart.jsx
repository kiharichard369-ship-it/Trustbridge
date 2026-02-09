import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  fetchCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  selectCart,
  selectCartLoading
} from '../redux/cartSlice';
import '../styles/ShoppingCart.css';

const ShoppingCart = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector(selectCart);
  const loading = useSelector(selectCartLoading);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const handleQuantityChange = (item_id, newQuantity) => {
    if (newQuantity === 0) {
      handleRemoveItem(item_id);
    } else {
      dispatch(updateCartItem({ item_id, item_quantity: newQuantity }));
    }
  };

  const handleRemoveItem = (item_id) => {
    if (window.confirm('Remove this item from cart?')) {
      dispatch(removeCartItem(item_id));
    }
  };

  const handleClearCart = () => {
    if (window.confirm('Clear entire cart?')) {
      dispatch(clearCart());
    }
  };

  if (loading) {
    return <div className="shopping-cart"><p>Loading cart...</p></div>;
  }

  if (!cart.cart_items || cart.cart_items.length === 0) {
    return (
      <div className="shopping-cart empty-state">
        <h2>Your cart is empty</h2>
        <p>Start shopping and add items to your cart</p>
        <button onClick={() => navigate('/products')} className="btn-primary">
          Browse Products
        </button>
      </div>
    );
  }

  const estimatedTax = cart.cart_total_price * 0.1;
  const finalTotal = cart.cart_total_price + estimatedTax;

  return (
    <div className="shopping-cart">
      <div className="cart-container">
        {/* Cart Items */}
        <div className="cart-items-section">
          <h1>Shopping Cart ({cart.cart_item_count} items)</h1>
          <table className="cart-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Merchant</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Subtotal</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {cart.cart_items.map((item) => (
                <tr key={item.item_id}>
                  <td>
                    <div className="product-info">
                      <img src={item.product_image_url} alt={item.product_name} />
                      <div>
                        <h4>{item.product_name}</h4>
                        <p>{item.product_category}</p>
                      </div>
                    </div>
                  </td>
                  <td>{item.merchant_business_name}</td>
                  <td>KES {item.item_unit_price.toLocaleString()}</td>
                  <td>
                    <div className="quantity-control">
                      <button onClick={() => handleQuantityChange(item.item_id, item.item_quantity - 1)}>
                        −
                      </button>
                      <input
                        type="number"
                        value={item.item_quantity}
                        onChange={(e) =>
                          handleQuantityChange(item.item_id, parseInt(e.target.value))
                        }
                        min="1"
                        max="100"
                      />
                      <button onClick={() => handleQuantityChange(item.item_id, item.item_quantity + 1)}>
                        +
                      </button>
                    </div>
                  </td>
                  <td className="subtotal">
                    KES {item.item_subtotal.toLocaleString()}
                  </td>
                  <td>
                    <button
                      className="btn-remove"
                      onClick={() => handleRemoveItem(item.item_id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Cart Summary */}
        <div className="cart-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>KES {cart.cart_total_price.toLocaleString()}</span>
          </div>
          <div className="summary-row">
            <span>Estimated Tax (10%):</span>
            <span>KES {estimatedTax.toLocaleString()}</span>
          </div>
          <div className="summary-row total">
            <span>Total:</span>
            <span>KES {finalTotal.toLocaleString()}</span>
          </div>

          <button className="btn-checkout">
            Proceed to Checkout
          </button>

          <button
            className="btn-continue"
            onClick={() => navigate('/products')}
          >
            Continue Shopping
          </button>

          <button
            className="btn-clear"
            onClick={handleClearCart}
          >
            Clear Cart
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShoppingCart;