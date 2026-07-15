// DealKart - Cashback Deal Platform
// Main JavaScript File

// Configuration - UPDATE THESE VALUES BEFORE DEPLOYMENT
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
  ADMIN_WHATSAPP: '917004984949',
  CALLMEBOT_API_KEY: 'YOUR_CALLMEBOT_API_KEY'
};

async function apiCall(action, method = 'GET', data = null) {
  const url = new URL(CONFIG.API_URL);
  url.searchParams.append('action', action);
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  if (data && method === 'POST') options.body = JSON.stringify(data);
  try {
    const response = await fetch(url.toString(), options);
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, error: 'Network error. Please try again.' };
  }
}

function getSession() {
  const session = sessionStorage.getItem('dealKartSession');
  return session ? JSON.parse(session) : null;
}

function setSession(user) { sessionStorage.setItem('dealKartSession', JSON.stringify(user)); }
function clearSession() { sessionStorage.removeItem('dealKartSession'); }
function isLoggedIn() { return getSession() !== null; }
function requireAuth() { if (!isLoggedIn()) { window.location.href = 'login.html'; return false; } return true; }

async function sendWhatsApp(phone, message) {
  const formattedPhone = phone.replace(/[^0-9]/g, '');
  const encodedMessage = encodeURIComponent(message);
  const url = `https://api.callmebot.com/whatsapp.php?phone=${formattedPhone}&text=${encodedMessage}&apikey=${CONFIG.CALLMEBOT_API_KEY}`;
  try {
    await fetch(url);
    return true;
  } catch (error) {
    window.open(`https://wa.me/${formattedPhone}?text=${encodedMessage}`, '_blank');
    return true;
  }
}

function openWhatsApp(phone, message) {
  const formattedPhone = phone.replace(/[^0-9]/g, '');
  const encodedMessage = encodeURIComponent(message);
  window.open(`https://wa.me/${formattedPhone}?text=${encodedMessage}`, '_blank');
}

async function compressImage(file, maxSizeKB = 200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        let width = img.width, height = img.height;
        const maxDimension = 1200;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) { height = (height / width) * maxDimension; width = maxDimension; }
          else { width = (width / height) * maxDimension; height = maxDimension; }
        }
        canvas.width = width; canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.9;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxSizeKB * 1024 && quality > 0.1) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}

function formatCurrency(amount) { return '₹' + Number(amount).toLocaleString('en-IN'); }

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function showAlert(message, type = 'info') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;
  const container = document.querySelector('.container') || document.body;
  const firstChild = container.firstChild;
  if (firstChild) container.insertBefore(alertDiv, firstChild);
  else container.appendChild(alertDiv);
  setTimeout(() => alertDiv.remove(), 5000);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) { modal.classList.add('show'); document.body.style.overflow = 'hidden'; }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) { modal.classList.remove('show'); document.body.style.overflow = 'auto'; }
}

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('show');
    document.body.style.overflow = 'auto';
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.show').forEach(modal => {
      modal.classList.remove('show');
    });
    document.body.style.overflow = 'auto';
  }
});

function getPlatformClass(platform) {
  const platforms = { 'Amazon': 'platform-amazon', 'Flipkart': 'platform-flipkart', 'Meesho': 'platform-meesho' };
  return platforms[platform] || 'platform-amazon';
}

function getStatusClass(status) {
  const statuses = {
    'pending': 'status-pending', 'processing': 'status-processing', 'completed': 'status-completed',
    'rejected': 'status-rejected', 'verified': 'status-verified', 'booked': 'status-pending',
    'order_form_filled': 'status-processing', 'refund_form_filled': 'status-processing', 'paid': 'status-completed'
  };
  return statuses[status?.toLowerCase()] || 'status-pending';
}

function formatStatus(status) {
  const statusMap = {
    'pending': 'Pending', 'processing': 'Processing', 'completed': 'Completed', 'rejected': 'Rejected',
    'verified': 'Verified', 'booked': 'Booked', 'order_form_filled': 'Order Form Filled',
    'refund_form_filled': 'Refund Form Filled', 'paid': 'Cashback Sent'
  };
  return statusMap[status?.toLowerCase()] || status;
}

document.addEventListener('DOMContentLoaded', () => {
  updateNavigation();
  if (typeof loadDeals === 'function') loadDeals();
  if (typeof loadMyOrders === 'function') loadMyOrders();
  if (typeof loadMediatorData === 'function') loadMediatorData();
});

function updateNavigation() {
  const session = getSession();
  document.querySelectorAll('.nav-buttons').forEach(nav => {
    if (session) {
      const dashboardLink = session.role === 'mediator' ? 'mediator-dashboard.html' : 'buyer-dashboard.html';
      nav.querySelectorAll('[href="login.html"]').forEach(btn => {
        btn.href = dashboardLink;
        btn.textContent = 'Dashboard';
      });
      if (!nav.querySelector('.logout-btn')) {
        const logoutBtn = document.createElement('a');
        logoutBtn.href = '#';
        logoutBtn.className = 'btn btn-secondary logout-btn';
        logoutBtn.textContent = 'Logout';
        logoutBtn.onclick = (e) => { e.preventDefault(); clearSession(); window.location.href = 'index.html'; };
        nav.appendChild(logoutBtn);
      }
    }
  });
}

window.DealKart = {
  apiCall, getSession, setSession, clearSession, isLoggedIn, requireAuth,
  sendWhatsApp, openWhatsApp, compressImage, formatCurrency, formatDate,
  showAlert, openModal, closeModal, getPlatformClass, getStatusClass, formatStatus, CONFIG
};
