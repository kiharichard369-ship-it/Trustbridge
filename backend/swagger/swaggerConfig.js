// swagger/swaggerConfig.js
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TrustBridge E-Commerce Platform API',
      version: '1.0.0',
      description: `
      
        **Authentication:**
        All protected endpoints require JWT Bearer token in Authorization header.
        Obtain token via POST /api/auth/login
        
        **Rate Limiting:**
        - General endpoints: 100 requests per 15 minutes
        - Auth endpoints: 5 failed attempts per 15 minutes
        - Upload endpoints: 10 requests per hour
        - Admin endpoints: 50 requests per 15 minutes
      `,
      contact: {
        name: 'TrustBridge Development Team',
        email: 'support@trustbridge.com',
        url: 'https://trustbridge.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
        description: 'Development Server',
        variables: {
          basePath: {
            default: '/api'
          }
        }
      },
      {
        url: 'https://api.trustbridge.com/api',
        description: 'Production Server'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from login endpoint. Include in Authorization header as: Bearer <token>'
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication error - missing or invalid token',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        },
        ForbiddenError: {
          description: 'Authorization error - insufficient permissions',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        },
        ValidationError: {
          description: 'Validation error - invalid request parameters',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        }
      },
      schemas: {
        // ============ USER & AUTHENTICATION SCHEMAS ============
        User: {
          type: 'object',
          properties: {
            user_id: {
              type: 'integer',
              example: 1,
              description: 'Unique user identifier'
            },
            user_email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            user_name: {
              type: 'string',
              example: 'John Doe'
            },
            user_role: {
              type: 'string',
              enum: ['consumer', 'merchant', 'admin'],
              example: 'consumer',
              description: 'User role for authorization'
            },
            user_status: {
              type: 'string',
              enum: ['active', 'inactive', 'suspended'],
              example: 'active'
            },
            user_created_at: {
              type: 'string',
              format: 'date-time'
            },
            user_updated_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['user_id', 'user_email', 'user_name', 'user_role']
        },

        LoginRequest: {
          type: 'object',
          properties: {
            user_email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            user_password: {
              type: 'string',
              format: 'password',
              example: 'SecurePassword123'
            }
          },
          required: ['user_email', 'user_password']
        },

        LoginResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Login successful'
            },
            token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
              description: 'JWT bearer token for authentication'
            },
            user: {
              $ref: '#/components/schemas/User'
            }
          }
        },

        // ============ MERCHANT SCHEMAS ============
        Merchant: {
          type: 'object',
          properties: {
            merchant_id: {
              type: 'integer',
              example: 1
            },
            merchant_user_id: {
              type: 'integer',
              example: 1
            },
            merchant_business_name: {
              type: 'string',
              example: 'TechHub Kenya Ltd'
            },
            merchant_business_registration: {
              type: 'string',
              example: 'BRN-2024-001234'
            },
            merchant_phone_number: {
              type: 'string',
              example: '+254712345678'
            },
            merchant_location: {
              type: 'string',
              example: 'Nairobi, Kenya'
            },
            merchant_description: {
              type: 'string',
              example: 'Premium electronics and gadgets retailer'
            },
            merchant_verification_status: {
              type: 'string',
              enum: ['pending', 'verified', 'rejected', 'suspended'],
              example: 'verified'
            },
            merchant_credibility_score: {
              type: 'number',
              format: 'decimal',
              minimum: 0,
              maximum: 5,
              example: 4.5,
              description: 'Credibility score from 0.0 to 5.0'
            },
            merchant_verification_date: {
              type: 'string',
              format: 'date-time'
            },
            merchant_created_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        },

        // ============ PRODUCT SCHEMAS ============
        Product: {
          type: 'object',
          properties: {
            product_id: {
              type: 'integer',
              example: 1
            },
            product_merchant_id: {
              type: 'integer',
              example: 1
            },
            product_name: {
              type: 'string',
              example: 'iPhone 15 Pro'
            },
            product_description: {
              type: 'string',
              example: 'Latest Apple smartphone with advanced features'
            },
            product_category: {
              type: 'string',
              enum: ['electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive'],
              example: 'electronics'
            },
            product_price: {
              type: 'number',
              format: 'decimal',
              example: 99999.99
            },
            product_stock_quantity: {
              type: 'integer',
              example: 50
            },
            product_status: {
              type: 'string',
              enum: ['active', 'inactive', 'discontinued'],
              example: 'active'
            },
            product_image_url: {
              type: 'string',
              example: '/uploads/products/1/image1.jpg'
            },
            product_created_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        },

        // ============ CART SCHEMAS ============
        CartItem: {
          type: 'object',
          properties: {
            item_id: {
              type: 'integer'
            },
            product_id: {
              type: 'integer'
            },
            product_name: {
              type: 'string'
            },
            product_image_url: {
              type: 'string'
            },
            item_quantity: {
              type: 'integer',
              minimum: 1
            },
            item_unit_price: {
              type: 'number',
              format: 'decimal',
              description: 'Price snapshot at time of adding to cart'
            },
            item_subtotal: {
              type: 'number',
              format: 'decimal'
            }
          }
        },

        Cart: {
          type: 'object',
          properties: {
            cart_id: {
              type: 'integer'
            },
            cart_user_id: {
              type: 'integer'
            },
            cart_item_count: {
              type: 'integer',
              example: 3
            },
            cart_total_price: {
              type: 'number',
              format: 'decimal',
              example: 250000.00
            },
            cart_items: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/CartItem'
              }
            },
            cart_created_at: {
              type: 'string',
              format: 'date-time'
            },
            cart_updated_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        },

        // ============ PRICE SCHEMAS ============
        PriceComparison: {
          type: 'object',
          properties: {
            product_id: {
              type: 'integer'
            },
            product_name: {
              type: 'string'
            },
            product_price: {
              type: 'number',
              format: 'decimal'
            },
            merchant_business_name: {
              type: 'string'
            },
            merchant_credibility_score: {
              type: 'number',
              format: 'decimal'
            },
            lowest_price: {
              type: 'number',
              format: 'decimal',
              description: 'Lowest price available'
            },
            price_saved_potential: {
              type: 'number',
              format: 'decimal',
              description: 'Potential savings vs highest price'
            }
          }
        },

        PriceHistory: {
          type: 'object',
          properties: {
            product_id: {
              type: 'integer'
            },
            product_name: {
              type: 'string'
            },
            history: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  price_amount: {
                    type: 'number',
                    format: 'decimal'
                  },
                  price_recorded_at: {
                    type: 'string',
                    format: 'date-time'
                  },
                  price_platform_source: {
                    type: 'string'
                  }
                }
              }
            },
            statistics: {
              type: 'object',
              properties: {
                average_price: {
                  type: 'number',
                  format: 'decimal'
                },
                min_price: {
                  type: 'number',
                  format: 'decimal'
                },
                max_price: {
                  type: 'number',
                  format: 'decimal'
                },
                price_trend: {
                  type: 'string',
                  enum: ['ascending', 'descending', 'stable']
                }
              }
            }
          }
        },

        PriceAlert: {
          type: 'object',
          properties: {
            alert_id: {
              type: 'integer'
            },
            product_id: {
              type: 'integer'
            },
            product_name: {
              type: 'string'
            },
            alert_target_price: {
              type: 'number',
              format: 'decimal'
            },
            alert_is_active: {
              type: 'boolean'
            },
            alert_created_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        },

        // ============ ADMIN SCHEMAS ============
        DashboardStats: {
          type: 'object',
          properties: {
            total_users: {
              type: 'integer',
              example: 150
            },
            total_consumers: {
              type: 'integer',
              example: 100
            },
            total_merchants: {
              type: 'integer',
              example: 40
            },
            verified_merchants: {
              type: 'integer',
              example: 35
            },
            pending_verifications: {
              type: 'integer',
              example: 5
            },
            total_products: {
              type: 'integer',
              example: 500
            },
            total_fraud_flags: {
              type: 'integer',
              example: 8
            },
            high_risk_merchants: {
              type: 'integer',
              example: 2
            }
          }
        },

        FraudFlag: {
          type: 'object',
          properties: {
            fraud_id: {
              type: 'integer'
            },
            merchant_id: {
              type: 'integer'
            },
            merchant_business_name: {
              type: 'string'
            },
            fraud_score: {
              type: 'integer',
              minimum: 0,
              maximum: 100,
              description: 'Higher score = higher risk'
            },
            fraud_reason: {
              type: 'array',
              items: {
                type: 'string'
              }
            },
            fraud_detection_date: {
              type: 'string',
              format: 'date-time'
            },
            fraud_action_taken: {
              type: 'string',
              enum: ['none', 'warning', 'suspended', 'reviewed']
            }
          }
        },

        LoginLog: {
          type: 'object',
          properties: {
            login_id: {
              type: 'integer'
            },
            user_id: {
              type: 'integer'
            },
            user_email: {
              type: 'string',
              format: 'email'
            },
            login_timestamp: {
              type: 'string',
              format: 'date-time'
            },
            login_ip_address: {
              type: 'string',
              example: '192.168.1.1'
            },
            login_status: {
              type: 'string',
              enum: ['success', 'failed']
            },
            login_failure_reason: {
              type: 'string',
              nullable: true
            }
          }
        },

        VerificationRequest: {
          type: 'object',
          properties: {
            verification_id: {
              type: 'integer'
            },
            merchant_id: {
              type: 'integer'
            },
            merchant_business_name: {
              type: 'string'
            },
            verification_status: {
              type: 'string',
              enum: ['pending', 'approved', 'rejected']
            },
            verification_submitted_date: {
              type: 'string',
              format: 'date-time'
            },
            verification_reviewed_date: {
              type: 'string',
              format: 'date-time',
              nullable: true
            },
            verification_comments: {
              type: 'string',
              nullable: true
            }
          }
        },

        AuditLog: {
          type: 'object',
          properties: {
            audit_id: {
              type: 'integer'
            },
            admin_id: {
              type: 'integer'
            },
            admin_email: {
              type: 'string'
            },
            action_type: {
              type: 'string',
              enum: ['create', 'read', 'update', 'delete', 'approve', 'reject', 'suspend', 'flag']
            },
            target_entity: {
              type: 'string'
            },
            target_id: {
              type: 'integer'
            },
            description: {
              type: 'string'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            }
          }
        },

        MarketIntelligence: {
          type: 'object',
          properties: {
            total_products: {
              type: 'integer'
            },
            products_by_category: {
              type: 'object',
              additionalProperties: {
                type: 'integer'
              }
            },
            average_price_by_category: {
              type: 'object',
              additionalProperties: {
                type: 'number'
              }
            },
            total_merchants: {
              type: 'integer'
            },
            verified_merchants: {
              type: 'integer'
            },
            average_merchant_credibility: {
              type: 'number',
              format: 'decimal'
            },
            total_consumers: {
              type: 'integer'
            },
            fraud_statistics: {
              type: 'object',
              properties: {
                total_flagged: {
                  type: 'integer'
                },
                high_risk_count: {
                  type: 'integer'
                },
                fraud_detection_rate: {
                  type: 'number',
                  format: 'decimal'
                }
              }
            }
          }
        },

        // ============ RESPONSE SCHEMAS ============
        ErrorResponse: {
          type: 'object',
          properties: {
            error: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'User-friendly error message'
            },
            code: {
              type: 'string',
              example: 'VALIDATION_ERROR'
            },
            status: {
              type: 'integer',
              example: 400
            },
            details: {
              type: 'object',
              nullable: true,
              description: 'Additional error details'
            }
          }
        },

        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Operation completed successfully'
            },
            data: {
              type: 'object',
              nullable: true
            }
          }
        },

        Pagination: {
          type: 'object',
          properties: {
            current_page: {
              type: 'integer',
              example: 1
            },
            total_pages: {
              type: 'integer',
              example: 5
            },
            total_items: {
              type: 'integer',
              example: 100
            },
            items_per_page: {
              type: 'integer',
              example: 20
            },
            has_next: {
              type: 'boolean',
              example: true
            },
            has_previous: {
              type: 'boolean',
              example: false
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Authentication',
        description: 'User registration, login, and token management'
      },
      {
        name: 'Merchant Management',
        description: 'Merchant profile and verification operations'
      },
      {
        name: 'Products',
        description: 'Product catalog, creation, and management'
      },
      {
        name: 'Price Comparison',
        description: 'Price comparison, history, and alerts'
      },
      {
        name: 'Shopping Cart',
        description: 'Cart management and item operations'
      },
      {
        name: 'Admin Dashboard',
        description: 'Admin statistics and overview'
      },
      {
        name: 'Admin Users',
        description: 'User management and role assignment'
      },
      {
        name: 'Admin Verification',
        description: 'Merchant verification queue management'
      },
      {
        name: 'Admin Login Activity',
        description: 'Login monitoring and security tracking'
      },
      {
        name: 'Admin Fraud Management',
        description: 'Fraud detection and merchant flagging'
      },
      {
        name: 'Admin Market Intelligence',
        description: 'Market analytics and statistics'
      },
      {
        name: 'Admin Audit',
        description: 'Admin action audit trail and logging'
      }
    ]
  },
  apis: [
    './routes/authRoutes.js',
    './routes/merchantRoutes.js',
    './routes/productRoutes.js',
    './routes/priceComparisonRoutes.js',
    './routes/cartRoutes.js',
    './routes/adminRoutes.js'
  ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;