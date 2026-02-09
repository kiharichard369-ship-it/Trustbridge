const pool = require('../config/database');

class AuditService {
  /**
   * Log an admin action
   * @param {number} adminId - Admin user ID
   * @param {string} action - Action performed
   * @param {string} resourceType - Type of resource affected
   * @param {number} resourceId - ID of resource affected
   * @param {object} details - Additional details
   * @param {object} oldValues - Previous values (for updates)
   * @param {object} newValues - New values (for updates)
   * @param {string} ipAddress - IP address of admin
   * @param {string} userAgent - User agent string
   */
  async logAction(
    adminId,
    action,
    resourceType = null,
    resourceId = null,
    details = null,
    oldValues = null,
    newValues = null,
    ipAddress = null,
    userAgent = null
  ) {
    try {
      await pool.query(
        `INSERT INTO audit_logs 
         (audit_admin_id, audit_action, audit_resource_type, audit_resource_id, 
          audit_details, audit_old_values, audit_new_values, audit_ip_address, 
          audit_user_agent, audit_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          adminId,
          action,
          resourceType,
          resourceId,
          details ? JSON.stringify(details) : null,
          oldValues ? JSON.stringify(oldValues) : null,
          newValues ? JSON.stringify(newValues) : null,
          ipAddress,
          userAgent,
          'success'
        ]
      );
      return true;
    } catch (error) {
      console.error('Error logging audit action:', error);
      throw error;
    }
  }

  /**
   * Log a failed action
   */
  async logFailedAction(
    adminId,
    action,
    resourceType = null,
    resourceId = null,
    failureReason = null,
    ipAddress = null,
    userAgent = null
  ) {
    try {
      await pool.query(
        `INSERT INTO audit_logs 
         (audit_admin_id, audit_action, audit_resource_type, audit_resource_id, 
          audit_details, audit_ip_address, audit_user_agent, audit_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          adminId,
          action,
          resourceType,
          resourceId,
          failureReason ? JSON.stringify({ reason: failureReason }) : null,
          ipAddress,
          userAgent,
          'failed'
        ]
      );
      return true;
    } catch (error) {
      console.error('Error logging failed audit action:', error);
      throw error;
    }
  }

  /**
   * Get audit trail for a specific admin
   */
  async getAdminAuditTrail(adminId, limit = 100, offset = 0) {
    try {
      const result = await pool.query(
        `SELECT 
          a.*,
          u.user_email as admin_email,
          u.user_name as admin_name
         FROM audit_logs a
         JOIN users u ON a.audit_admin_id = u.user_id
         WHERE a.audit_admin_id = $1
         ORDER BY a.audit_timestamp DESC
         LIMIT $2 OFFSET $3`,
        [adminId, limit, offset]
      );

      const countResult = await pool.query(
        'SELECT COUNT(*) as total FROM audit_logs WHERE audit_admin_id = $1',
        [adminId]
      );

      return {
        logs: result.rows,
        total: parseInt(countResult.rows[0].total),
        limit,
        offset
      };
    } catch (error) {
      console.error('Error getting admin audit trail:', error);
      throw error;
    }
  }

  /**
   * Get audit trail for a specific resource
   */
  async getResourceAuditTrail(resourceType, resourceId) {
    try {
      const result = await pool.query(
        `SELECT 
          a.*,
          u.user_email as admin_email,
          u.user_name as admin_name
         FROM audit_logs a
         JOIN users u ON a.audit_admin_id = u.user_id
         WHERE a.audit_resource_type = $1 AND a.audit_resource_id = $2
         ORDER BY a.audit_timestamp DESC`,
        [resourceType, resourceId]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting resource audit trail:', error);
      throw error;
    }
  }

  /**
   * Get all audit logs with filtering
   */
  async getAllAuditLogs(filters = {}, limit = 50, offset = 0) {
    try {
      let query = `SELECT 
        a.*,
        u.user_email as admin_email,
        u.user_name as admin_name
       FROM audit_logs a
       JOIN users u ON a.audit_admin_id = u.user_id WHERE 1=1`;

      const values = [];
      let paramCount = 1;

      // Add filters
      if (filters.adminId) {
        query += ` AND a.audit_admin_id = $${paramCount}`;
        values.push(filters.adminId);
        paramCount++;
      }

      if (filters.action) {
        query += ` AND a.audit_action = $${paramCount}`;
        values.push(filters.action);
        paramCount++;
      }

      if (filters.resourceType) {
        query += ` AND a.audit_resource_type = $${paramCount}`;
        values.push(filters.resourceType);
        paramCount++;
      }

      if (filters.status) {
        query += ` AND a.audit_status = $${paramCount}`;
        values.push(filters.status);
        paramCount++;
      }

      if (filters.startDate) {
        query += ` AND a.audit_timestamp >= $${paramCount}`;
        values.push(filters.startDate);
        paramCount++;
      }

      if (filters.endDate) {
        query += ` AND a.audit_timestamp <= $${paramCount}`;
        values.push(filters.endDate);
        paramCount++;
      }

      query += ` ORDER BY a.audit_timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
      values.push(limit, offset);

      const result = await pool.query(query, values);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM audit_logs a WHERE 1=1';
      const countValues = [];
      let countParamCount = 1;

      if (filters.adminId) {
        countQuery += ` AND a.audit_admin_id = $${countParamCount}`;
        countValues.push(filters.adminId);
        countParamCount++;
      }
      if (filters.action) {
        countQuery += ` AND a.audit_action = $${countParamCount}`;
        countValues.push(filters.action);
        countParamCount++;
      }
      if (filters.resourceType) {
        countQuery += ` AND a.audit_resource_type = $${countParamCount}`;
        countValues.push(filters.resourceType);
        countParamCount++;
      }
      if (filters.status) {
        countQuery += ` AND a.audit_status = $${countParamCount}`;
        countValues.push(filters.status);
        countParamCount++;
      }

      const countResult = await pool.query(countQuery, countValues);

      return {
        logs: result.rows,
        total: parseInt(countResult.rows[0].total),
        limit,
        offset
      };
    } catch (error) {
      console.error('Error getting audit logs:', error);
      throw error;
    }
  }

  /**
   * Get audit summary statistics
   */
  async getAuditSummary(days = 7) {
    try {
      const result = await pool.query(
        `SELECT 
          COUNT(*) as total_actions,
          COUNT(DISTINCT audit_admin_id) as admins_active,
          SUM(CASE WHEN audit_status = 'success' THEN 1 ELSE 0 END) as successful_actions,
          SUM(CASE WHEN audit_status = 'failed' THEN 1 ELSE 0 END) as failed_actions,
          COUNT(DISTINCT audit_resource_type) as resource_types_modified
         FROM audit_logs
         WHERE audit_timestamp >= NOW() - INTERVAL '1 day' * $1`,
        [days]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error getting audit summary:', error);
      throw error;
    }
  }

  /**
   * Get most active admins
   */
  async getMostActiveAdmins(limit = 10) {
    try {
      const result = await pool.query(
        `SELECT 
          a.audit_admin_id,
          u.user_email,
          u.user_name,
          COUNT(*) as action_count,
          MAX(a.audit_timestamp) as last_action
         FROM audit_logs a
         JOIN users u ON a.audit_admin_id = u.user_id
         WHERE a.audit_timestamp >= NOW() - INTERVAL '30 days'
         GROUP BY a.audit_admin_id, u.user_email, u.user_name
         ORDER BY action_count DESC
         LIMIT $1`,
        [limit]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting most active admins:', error);
      throw error;
    }
  }

  /**
   * Export audit logs
   */
  async exportAuditLogs(filters = {}, format = 'json') {
    try {
      const { logs } = await this.getAllAuditLogs(filters, 10000, 0);

      if (format === 'json') {
        return logs;
      }

      // CSV format
      if (format === 'csv') {
        const headers = [
          'Audit ID',
          'Admin Email',
          'Admin Name',
          'Action',
          'Resource Type',
          'Resource ID',
          'Status',
          'Timestamp',
          'IP Address'
        ];

        const rows = logs.map(log => [
          log.audit_id,
          log.admin_email,
          log.admin_name,
          log.audit_action,
          log.audit_resource_type || 'N/A',
          log.audit_resource_id || 'N/A',
          log.audit_status,
          new Date(log.audit_timestamp).toISOString(),
          log.audit_ip_address || 'N/A'
        ]);

        return { headers, rows };
      }

      return logs;
    } catch (error) {
      console.error('Error exporting audit logs:', error);
      throw error;
    }
  }

  /**
   * Detect suspicious activities
   */
  async detectSuspiciousActivities() {
    try {
      const suspicious = [];

      // Multiple failed actions by same admin
      const failedActions = await pool.query(
        `SELECT 
          audit_admin_id,
          COUNT(*) as failed_count
         FROM audit_logs
         WHERE audit_status = 'failed' 
         AND audit_timestamp >= NOW() - INTERVAL '1 hour'
         GROUP BY audit_admin_id
         HAVING COUNT(*) >= 5`
      );

      if (failedActions.rows.length > 0) {
        suspicious.push({
          type: 'multiple_failed_actions',
          severity: 'medium',
          details: failedActions.rows
        });
      }

      // Unusual access times
      const unusualTimes = await pool.query(
        `SELECT 
          audit_admin_id,
          COUNT(*) as action_count,
          MAX(audit_timestamp) as last_action
         FROM audit_logs
         WHERE (EXTRACT(HOUR FROM audit_timestamp) < 6 OR EXTRACT(HOUR FROM audit_timestamp) > 22)
         AND audit_timestamp >= NOW() - INTERVAL '24 hours'
         GROUP BY audit_admin_id
         HAVING COUNT(*) >= 10`
      );

      if (unusualTimes.rows.length > 0) {
        suspicious.push({
          type: 'unusual_access_times',
          severity: 'low',
          details: unusualTimes.rows
        });
      }

      return suspicious;
    } catch (error) {
      console.error('Error detecting suspicious activities:', error);
      throw error;
    }
  }
}

module.exports = new AuditService();