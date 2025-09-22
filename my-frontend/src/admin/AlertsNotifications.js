import React, { useState, useEffect } from 'react';
import '../styles/Adminglobal.css';
import { getDepartmentByCategory, generateShortId } from './utils/departmentUtils';

const AlertsNotifications = () => {
  const [issues, setIssues] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      const response = await fetch('http://localhost:3013/api/issue/');
      if (response.ok) {
        const data = await response.json();
        const issuesData = data.response || data.issues || data.data || data;
        setIssues(Array.isArray(issuesData) ? issuesData : []);
        generateNotifications(issuesData);
      }
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateNotifications = (issuesData) => {
    const notificationsList = [];
    const now = new Date();

    // High priority notifications
    const highPriorityIssues = issuesData.filter(issue => issue.priority === 'high' && issue.status === 'submitted');
    highPriorityIssues.forEach(issue => {
      notificationsList.push({
        id: `high-${issue._id}`,
        type: 'critical',
        title: 'High Priority Issue Reported',
        message: `${issue.category} at ${issue.address}`,
        timestamp: new Date(issue.createdAt),
        issueId: generateShortId(issue._id),
        department: getDepartmentByCategory(issue.category),
        read: false
      });
    });

    // Old issues notifications
    const oldIssues = issuesData.filter(issue => {
      const issueDate = new Date(issue.createdAt);
      const daysDiff = (now - issueDate) / (1000 * 60 * 60 * 24);
      return daysDiff > 7 && issue.status !== 'resolved';
    });
    oldIssues.forEach(issue => {
      const daysDiff = Math.floor((now - new Date(issue.createdAt)) / (1000 * 60 * 60 * 24));
      notificationsList.push({
        id: `old-${issue._id}`,
        type: 'warning',
        title: 'Issue Requires Attention',
        message: `${issue.category} pending for ${daysDiff} days at ${issue.address}`,
        timestamp: new Date(issue.createdAt),
        issueId: generateShortId(issue._id),
        department: getDepartmentByCategory(issue.category),
        read: false
      });
    });

    // Recent submissions
    const recentIssues = issuesData
      .filter(issue => {
        const issueDate = new Date(issue.createdAt);
        const hoursDiff = (now - issueDate) / (1000 * 60 * 60);
        return hoursDiff <= 24;
      })
      .slice(0, 10);
    
    recentIssues.forEach(issue => {
      notificationsList.push({
        id: `new-${issue._id}`,
        type: 'info',
        title: 'New Issue Reported',
        message: `${issue.category} at ${issue.address}`,
        timestamp: new Date(issue.createdAt),
        issueId: generateShortId(issue._id),
        department: getDepartmentByCategory(issue.category),
        read: false
      });
    });

    // Sort by timestamp (newest first)
    notificationsList.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    setNotifications(notificationsList);
  };

  const getNotificationIcon = (type) => {
    switch(type) {
      case 'critical': return '🚨';
      case 'warning': return '⚠️';
      case 'info': return '📢';
      default: return '🔔';
    }
  };

  const getNotificationClass = (type) => {
    switch(type) {
      case 'critical': return 'notification-critical';
      case 'warning': return 'notification-warning';
      case 'info': return 'notification-info';
      default: return 'notification-default';
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - new Date(timestamp);
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    return notification.type === filter;
  });

  if (loading) {
    return <div className="alerts-notifications-container"><div className="loading">Loading notifications...</div></div>;
  }

  return (
    <div className="alerts-notifications-container">
      <div className="alerts-header">
        <h1 className="alerts-title">Alerts & Notifications</h1>
        <div className="alerts-stats">
          <div className="stat-item">
            <span className="stat-number">{notifications.filter(n => n.type === 'critical').length}</span>
            <span className="stat-label">Critical</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{notifications.filter(n => n.type === 'warning').length}</span>
            <span className="stat-label">Warnings</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{notifications.length}</span>
            <span className="stat-label">Total</span>
          </div>
        </div>
      </div>

      <div className="alerts-filters">
        <button 
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button 
          className={`filter-btn ${filter === 'critical' ? 'active' : ''}`}
          onClick={() => setFilter('critical')}
        >
          Critical ({notifications.filter(n => n.type === 'critical').length})
        </button>
        <button 
          className={`filter-btn ${filter === 'warning' ? 'active' : ''}`}
          onClick={() => setFilter('warning')}
        >
          Warnings ({notifications.filter(n => n.type === 'warning').length})
        </button>
        <button 
          className={`filter-btn ${filter === 'info' ? 'active' : ''}`}
          onClick={() => setFilter('info')}
        >
          Info ({notifications.filter(n => n.type === 'info').length})
        </button>
      </div>

      <div className="notifications-list">
        {filteredNotifications.map(notification => (
          <div key={notification.id} className={`notification-item ${getNotificationClass(notification.type)}`}>
            <div className="notification-icon">
              {getNotificationIcon(notification.type)}
            </div>
            <div className="notification-content">
              <div className="notification-header">
                <h3 className="notification-title">{notification.title}</h3>
                <span className="notification-time">{formatTimestamp(notification.timestamp)}</span>
              </div>
              <p className="notification-message">{notification.message}</p>
              <div className="notification-meta">
                <span className="notification-issue-id">ID: {notification.issueId}</span>
                <span className="notification-department">{notification.department}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredNotifications.length === 0 && (
        <div className="no-notifications">
          <div className="no-notifications-icon">🔔</div>
          <h3>No notifications</h3>
          <p>No {filter === 'all' ? '' : filter} notifications at this time.</p>
        </div>
      )}
    </div>
  );
};

export default AlertsNotifications;