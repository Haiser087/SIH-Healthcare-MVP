import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Breadcrumb = ({ items = [] }) => {
  const navigate = useNavigate();

  const handleBackClick = () => {
    // Use navigate(-1) as fallback, but prefer specific routes
    const previousItem = items[items.length - 2];
    if (previousItem && previousItem.path) {
      navigate(previousItem.path);
    } else {
      navigate(-1);
    }
  };

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-6">
      {/* Back button */}
      <button
        onClick={handleBackClick}
        className="flex items-center text-blue-600 hover:text-blue-800 font-medium mr-4"
      >
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      {/* Breadcrumb items */}
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          )}
          
          {index === items.length - 1 ? (
            // Current page - not clickable
            <span className="font-medium text-gray-900">{item.label}</span>
          ) : (
            // Previous pages - clickable
            <Link
              to={item.path}
              className="text-blue-600 hover:text-blue-800 hover:underline"
            >
              {item.label}
            </Link>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};

export default Breadcrumb;
