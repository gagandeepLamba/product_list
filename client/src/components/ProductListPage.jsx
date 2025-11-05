import React, { useState, useEffect } from 'react';
import { fetchProducts, fetchCategories } from '../api';
import AddProductPage from './AddProductPage';
import './ProductListPage.css';

const ProductListPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['all']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalProducts: 0,
    hasNext: false,
    hasPrev: false
  });
  const [filters, setFilters] = useState({
    category: 'all',
    page: 1,
    limit: 5
  });

  // Fetch products from API
  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await fetchProducts(filters.page, filters.limit, filters.category);
      setProducts(data.products);
      setPagination(data.pagination);
      setError(null);
    } catch (err) {
      setError('Failed to fetch products');
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };


  const loadCategories = async () => {
    try {
      const cats = await fetchCategories();
      setCategories(['all', ...cats]);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };


  useEffect(() => {
    loadProducts();
    loadCategories();
  }, [filters]);


  const handleProductCreated = () => {
    loadProducts();
    setShowForm(false);
  };


  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
  };


  const handleCategoryChange = (e) => {
    setFilters(prev => ({
      ...prev,
      category: e.target.value,
      page: 1
    }));
  };


  const handleLimitChange = (e) => {
    setFilters(prev => ({
      ...prev,
      limit: parseInt(e.target.value),
      page: 1
    }));
  };


  const formatStockStatus = (quantity) => {
    if (quantity > 0) {
      return `${quantity} in stock`;
    } else {
      return 'Product Out of stock';
    }
  };


  const getStockStatusClass = (quantity) => {
    return quantity > 0 ? 'in-stock' : 'out-of-stock';
  };

  if (loading && products.length === 0) {
    return <div className="loading">Loading Products...</div>;
  }

  if (error && products.length === 0) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="product-list-container">
      <div className="header-section">
        <h2>Product List</h2>
        <button
          className="add-product-btn"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add New Product'}
        </button>
      </div>

      {showForm && (
        <AddProductPage
          onProductCreated={handleProductCreated}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="filters">
        <div className="filter-group">
          <label htmlFor="category-filter">Category:</label>
          <select
            id="category-filter"
            value={filters.category}
            onChange={handleCategoryChange}
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="limit-filter">Items per page:</label>
          <select
            id="limit-filter"
            value={filters.limit}
            onChange={handleLimitChange}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {products.length === 0 ? (
        <p>No products found.</p>
      ) : (
        <>
          <div className="products-table-container">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Price</th>
                  <th>Category</th>
                  <th>Stock Status</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>${product.price.toFixed(2)}</td>
                    <td>{product.category}</td>
                    <td>
                      <span className={`stock-status ${getStockStatusClass(product.stock_quantity)}`}>
                        {formatStockStatus(product.stock_quantity)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>


          <div className="pagination">
            <button
              onClick={() => handlePageChange(filters.page - 1)}
              disabled={!pagination.hasPrev}
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              onClick={() => handlePageChange(filters.page + 1)}
              disabled={!pagination.hasNext}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ProductListPage;