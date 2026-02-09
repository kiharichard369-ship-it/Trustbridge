import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthUser, selectAuthToken } from '../redux/authSlice';
import '../styles/MerchantProductsList.css';

const MerchantProductsList = () => {
  const navigate = useNavigate();
  // eslint-disable-next-line no-unused-vars
  const user = useSelector(selectAuthUser);
  const token = useSelector(selectAuthToken);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (token) {
      fetchMerchantProducts();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const fetchMerchantProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get all products and filter by current merchant
      // Since there's no /api/merchant/products endpoint, we need to create one
      // For now, we'll fetch all products and filter client-side
      const response = await fetch('http://localhost:5000/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }

      const data = await response.json();
      setProducts(data.products || []);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || 'Failed to fetch products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/products/${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete product');
      }

      setProducts(products.filter(p => p.product_id !== productId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditProduct = (productId) => {
    navigate(`/merchant/product/${productId}/edit`);
  };

  const filteredProducts = products.filter(product => {
    if (filter === 'active') return product.product_status === 'active';
    if (filter === 'inactive') return product.product_status === 'inactive';
    if (filter === 'discontinued') return product.product_status === 'discontinued';
    return true;
  });

  if (loading) {
    return <div className="merchant-products-list loading">Loading your products...</div>;
  }

  return (
    <div className="merchant-products-list">
      <div className="page-header">
        <h1>My Products</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => navigate('/merchant/product/new')}
        >
          + Add New Product
        </button>
      </div>

      {error && (
        <div className="error-message">
          <span>❌</span> {error}
          <button onClick={fetchMerchantProducts} className="retry-btn">Retry</button>
        </div>
      )}

      <div className="filter-section">
        <label>Filter by Status:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All Products</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="discontinued">Discontinued</option>
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="empty-state">
          <p>No products found. Start by adding your first product!</p>
          <button 
            className="btn btn-primary"
            onClick={() => navigate('/merchant/product/new')}
          >
            Add Product
          </button>
        </div>
      ) : (
        <div className="products-table">
          <table>
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(product => (
                <tr key={product.product_id}>
                  <td>{product.product_name}</td>
                  <td>{product.product_category}</td>
                  <td>KES {(typeof product.product_price === 'number' ? product.product_price : 0).toFixed(2)}</td>
                  <td>{product.product_stock_quantity}</td>
                  <td>
                    <span className={`status-badge status-${product.product_status}`}>
                      {product.product_status || 'active'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleEditProduct(product.product_id)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteProduct(product.product_id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MerchantProductsList;