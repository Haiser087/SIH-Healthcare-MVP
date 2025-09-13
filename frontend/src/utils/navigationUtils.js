/**
 * Navigation utilities for better route handling and navigation patterns
 */

export const NavigationRoutes = {
  HOME: '/',
  DOCTORS: '/doctors',
  ABOUT: '/about',
  CONTACT: '/contact',
  LOGIN: '/login',
  ADMIN_LOGIN: '/admin/login',
  PATIENT_DASHBOARD: '/patient/dashboard',
  DOCTOR_DASHBOARD: '/doctor/dashboard',
  ADMIN_DASHBOARD: '/admin/dashboard',
  MY_APPOINTMENTS: '/my-appointments',
  CHAT: '/chat',
  VIDEO_CALL: '/video'
};

/**
 * Generate breadcrumb items for different pages
 * @param {string} currentRoute - The current route
 * @param {object} params - Route parameters (doctorId, speciality, etc.)
 * @param {object} context - Additional context data (doctor info, etc.)
 * @returns {Array} Array of breadcrumb items
 */
export const generateBreadcrumbs = (currentRoute, params = {}, context = {}) => {
  const breadcrumbs = [];

  // Always start with Home
  breadcrumbs.push({ label: 'Home', path: NavigationRoutes.HOME });

  // Route-specific breadcrumbs
  switch (true) {
    case currentRoute.startsWith('/doctors'):
      breadcrumbs.push({ label: 'Find Doctors', path: NavigationRoutes.DOCTORS });
      if (params.speciality) {
        breadcrumbs.push({ label: `${params.speciality} Specialists` });
      }
      break;

    case currentRoute.startsWith('/doctor/'):
      breadcrumbs.push({ label: 'Find Doctors', path: NavigationRoutes.DOCTORS });
      if (context.doctor) {
        breadcrumbs.push({ label: context.doctor.name || 'Doctor Profile' });
      }
      break;

    case currentRoute.startsWith('/appointment/'):
      breadcrumbs.push({ label: 'Find Doctors', path: NavigationRoutes.DOCTORS });
      if (context.doctor) {
        breadcrumbs.push({ 
          label: context.doctor.name || 'Doctor', 
          path: `/doctor/${params.doctorId}` 
        });
        breadcrumbs.push({ label: 'Book Appointment' });
      }
      break;

    case currentRoute.startsWith('/patient/'):
      breadcrumbs.push({ label: 'Patient Dashboard', path: NavigationRoutes.PATIENT_DASHBOARD });
      if (currentRoute.includes('/appointments')) {
        breadcrumbs.push({ label: 'My Appointments' });
      } else if (currentRoute.includes('/chat')) {
        breadcrumbs.push({ label: 'Messages' });
      } else if (currentRoute.includes('/video-calls')) {
        breadcrumbs.push({ label: 'Video Calls' });
      }
      break;

    case currentRoute.startsWith('/doctor/'):
      breadcrumbs.push({ label: 'Doctor Dashboard', path: NavigationRoutes.DOCTOR_DASHBOARD });
      if (currentRoute.includes('/appointments')) {
        breadcrumbs.push({ label: 'Appointments' });
      }
      break;

    case currentRoute.startsWith('/admin/'):
      breadcrumbs.push({ label: 'Admin Dashboard', path: NavigationRoutes.ADMIN_DASHBOARD });
      if (currentRoute.includes('/doctors')) {
        breadcrumbs.push({ label: 'Manage Doctors' });
      } else if (currentRoute.includes('/patients')) {
        breadcrumbs.push({ label: 'Manage Patients' });
      }
      break;

    case currentRoute === NavigationRoutes.ABOUT:
      breadcrumbs.push({ label: 'About' });
      break;

    case currentRoute === NavigationRoutes.CONTACT:
      breadcrumbs.push({ label: 'Contact' });
      break;

    default:
      // For other routes, try to infer from the path
      const pathSegments = currentRoute.split('/').filter(Boolean);
      pathSegments.forEach(segment => {
        const label = segment.charAt(0).toUpperCase() + segment.slice(1).replace('-', ' ');
        breadcrumbs.push({ label });
      });
  }

  return breadcrumbs;
};

/**
 * Smart navigation function that handles different navigation scenarios
 * @param {function} navigate - React Router navigate function
 * @param {string} to - Target route or special navigation command
 * @param {object} options - Navigation options
 */
export const smartNavigate = (navigate, to, options = {}) => {
  const { fallback = '/', replace = false } = options;

  switch (to) {
    case 'back':
      // Try to go back, with fallback
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate(fallback, { replace });
      }
      break;
    
    case 'doctors':
      navigate(NavigationRoutes.DOCTORS, { replace });
      break;
    
    case 'home':
      navigate(NavigationRoutes.HOME, { replace });
      break;
    
    case 'dashboard':
      // Navigate to appropriate dashboard based on user role
      // This would need user context to determine the role
      navigate(fallback, { replace });
      break;
    
    default:
      navigate(to, { replace });
  }
};

/**
 * Check if navigation is safe (i.e., not going to cause infinite loops)
 * @param {string} from - Current route
 * @param {string} to - Target route
 * @returns {boolean} Whether the navigation is safe
 */
export const isNavigationSafe = (from, to) => {
  if (from === to) return false;
  
  // Add more safety checks as needed
  const unsafePatterns = [
    // Add patterns that should be avoided
  ];
  
  return !unsafePatterns.some(pattern => 
    (typeof pattern === 'string' && to.includes(pattern)) ||
    (pattern instanceof RegExp && pattern.test(to))
  );
};

/**
 * Get the appropriate back navigation route for a given page
 * @param {string} currentRoute - Current route
 * @param {object} context - Additional context
 * @returns {string} The route to navigate back to
 */
export const getBackRoute = (currentRoute, context = {}) => {
  switch (true) {
    case currentRoute.startsWith('/appointment/'):
      return context.selectedDoctor ? NavigationRoutes.DOCTORS : NavigationRoutes.DOCTORS;
    
    case currentRoute.startsWith('/doctor/'):
      return NavigationRoutes.DOCTORS;
    
    case currentRoute.startsWith('/patient/'):
      return NavigationRoutes.PATIENT_DASHBOARD;
    
    case currentRoute.startsWith('/admin/'):
      return NavigationRoutes.ADMIN_DASHBOARD;
    
    default:
      return NavigationRoutes.HOME;
  }
};

export default {
  NavigationRoutes,
  generateBreadcrumbs,
  smartNavigate,
  isNavigationSafe,
  getBackRoute
};
