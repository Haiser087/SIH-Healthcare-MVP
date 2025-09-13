import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { doctorAPI } from '../utils/api';
import { dummyDoctors } from '../data/dummyData';
import Footer from '../components/Footer';
import Breadcrumb from '../components/Breadcrumb';
import {
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  StarIcon,
  MapPinIcon,
  ClockIcon,
  CheckBadgeIcon,
  HeartIcon,
  AcademicCapIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import groupProfile from '../assets/assets_frontend/group_profiles.png';

const Doctors = () => {
  const { speciality } = useParams();
  const navigate = useNavigate();
  const { doctors, setDoctors, setLoading, setError, filters, setFilters, specializations, setSpecializations } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    let isActive = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        const [doctorsData, specializationsData] = await Promise.all([
          doctorAPI.getAllDoctors({
            page: currentPage,
            limit: 12,
            specialization: speciality || filters.specialization,
            search: searchTerm || filters.search,
            minRating: filters.minRating,
            maxFee: filters.maxFee,
            sortBy: filters.sortBy
          }),
          doctorAPI.getSpecializations()
        ]);
        
        if (!isActive) return;
        setDoctors(doctorsData.doctors);
        setPagination(doctorsData.pagination);
        setSpecializations(specializationsData.specializations);
      } catch (error) {
        if (isActive) setError('Failed to load doctors');
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchData();
    return () => { isActive = false };
  }, [currentPage, speciality, filters, searchTerm, setDoctors, setLoading, setError, setSpecializations]);

  const handleFilterChange = (key, value) => {
    setFilters({ [key]: value });
    setCurrentPage(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed === filters.search) return; // prevent duplicate fetch
    setFilters({ search: trimmed });
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      specialization: '',
      search: '',
      minRating: '',
      maxFee: '',
      sortBy: 'newest'
    });
    setSearchTerm('');
    setCurrentPage(1);
  };

  const handleViewDoctor = (doctorId) => {
    navigate(`/doctor/${doctorId}`);
  };

  const handleBookAppointment = (doctorId) => {
    navigate(`/appointment/${doctorId}`);
  };

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Find Doctors' },
    ...(speciality ? [{ label: `${speciality} Specialists` }] : [])
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb items={breadcrumbItems} />
        
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="relative">
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-green-600 bg-clip-text text-transparent mb-4">
              {speciality ? `${speciality} Specialists` : 'Find Your Perfect Doctor'}
            </h1>
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
              <SparklesIcon className="w-8 h-8 text-yellow-400 animate-pulse" />
            </div>
          </div>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Connect with qualified healthcare professionals and book appointments with ease.
            {speciality && ` Showing specialists in ${speciality}.`}
          </p>
          <div className="mt-6 flex justify-center space-x-8 text-sm text-gray-500">
            <div className="flex items-center space-x-2">
              <CheckBadgeIcon className="w-5 h-5 text-green-500" />
              <span>Verified Doctors</span>
            </div>
            <div className="flex items-center space-x-2">
              <ClockIcon className="w-5 h-5 text-blue-500" />
              <span>Instant Booking</span>
            </div>
            <div className="flex items-center space-x-2">
              <HeartIcon className="w-5 h-5 text-red-500" />
              <span>Quality Care</span>
            </div>
          </div>
        </motion.div>

        {/* Enhanced Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-10 border border-gray-100"
        >
          <div className="flex items-center mb-6">
            <AdjustmentsHorizontalIcon className="w-6 h-6 text-blue-600 mr-3" />
            <h2 className="text-2xl font-bold text-gray-900">Find Your Doctor</h2>
          </div>
          
          <form onSubmit={handleSearch} className="mb-8">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search doctors by name, specialization, or condition..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent text-lg transition-all"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg font-semibold"
              >
                Search Doctors
              </motion.button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <AcademicCapIcon className="w-4 h-4 mr-2 text-blue-600" />
                Specialization
              </label>
              <select
                value={filters.specialization}
                onChange={(e) => handleFilterChange('specialization', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent bg-gray-50 hover:bg-white transition-all"
              >
                <option value="">All Specializations</option>
                {specializations.map((spec) => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <StarIcon className="w-4 h-4 mr-2 text-yellow-500" />
                Min Rating
              </label>
              <select
                value={filters.minRating}
                onChange={(e) => handleFilterChange('minRating', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent bg-gray-50 hover:bg-white transition-all"
              >
                <option value="">Any Rating</option>
                <option value="4">⭐ 4+ Stars</option>
                <option value="3">⭐ 3+ Stars</option>
                <option value="2">⭐ 2+ Stars</option>
                <option value="1">⭐ 1+ Stars</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <span className="mr-2">💰</span>
                Max Fee (₹)
              </label>
              <input
                type="number"
                placeholder="e.g., 1000"
                value={filters.maxFee}
                onChange={(e) => handleFilterChange('maxFee', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent bg-gray-50 hover:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <AdjustmentsHorizontalIcon className="w-4 h-4 mr-2 text-purple-600" />
                Sort By
              </label>
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent bg-gray-50 hover:bg-white transition-all"
              >
                <option value="newest">🆕 Newest First</option>
                <option value="rating">⭐ Highest Rated</option>
                <option value="fee-low">💰 Fee: Low to High</option>
                <option value="fee-high">💎 Fee: High to Low</option>
                <option value="experience">🎓 Most Experienced</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center">
            <button
              onClick={clearFilters}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Clear All Filters
            </button>
            <div className="text-sm text-gray-600">
              {pagination.totalDoctors} doctors found
            </div>
          </div>
        </motion.div>

        {/* Enhanced Doctors Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
        {doctors.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {doctors.map((doctor, index) => (
                <motion.div
                  key={doctor._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 border border-gray-100 group"
                >
                  <div className="relative">
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-green-500"></div>
                    <div className="p-8">
                      <div className="flex items-start mb-6">
                        <div className="relative">
                          <img 
                            src={doctor.user?.profilePicture || groupProfile} 
                            alt={doctor.user?.name} 
                            className="w-20 h-20 rounded-full object-cover ring-4 ring-blue-100 group-hover:ring-blue-200 transition-all" 
                          />
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                            <CheckBadgeIcon className="w-3 h-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 ml-4">
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            Dr. {doctor.user?.name}
                          </h3>
                          <p className="text-blue-600 font-semibold mb-1">{doctor.specialization}</p>
                          <p className="text-gray-500 text-sm flex items-center">
                            <AcademicCapIcon className="w-4 h-4 mr-1" />
                            Senior Consultant
                          </p>
                          <p className="text-gray-600 text-sm flex items-center mt-1">
                            <ClockIcon className="w-4 h-4 mr-1" />
                            {doctor.experience} years experience
                          </p>
                        </div>
                      </div>
                    
                      <div className="mb-6">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <StarSolidIcon
                                  key={i}
                                  className={`w-4 h-4 ${i < Math.floor(doctor.rating?.average || 4.5) ? 'text-yellow-400' : 'text-gray-200'}`}
                                />
                              ))}
                            </div>
                            <span className="ml-2 text-sm font-medium text-gray-700">
                              {doctor.rating?.average || 4.5} ({doctor.rating?.count || 127} reviews)
                            </span>
                          </div>
                          <div className="flex items-center text-green-600">
                            <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
                            <span className="text-xs font-medium">Available</span>
                          </div>
                        </div>
                        
                        {doctor.bio ? (
                          <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                            {doctor.bio}
                          </p>
                        ) : (
                          <p className="text-gray-600 text-sm mb-3">
                            Experienced {doctor.specialization} specialist providing quality healthcare with personalized treatment plans.
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                          <div className="flex items-center">
                            <MapPinIcon className="w-3 h-3 mr-1" />
                            <span>City Hospital</span>
                          </div>
                          <div className="flex items-center">
                            <ClockIcon className="w-3 h-3 mr-1" />
                            <span>Next: Today 2:30 PM</span>
                          </div>
                        </div>
                      </div>
                    
                      <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-xl p-4 mb-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-2xl font-bold text-gray-900">
                              ₹{doctor.consultationFee || 500}
                            </div>
                            <div className="text-sm text-gray-600">
                              per consultation
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-green-600 font-medium">💰 Best Price</div>
                            <div className="text-xs text-gray-500">Save 20% today</div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex gap-3">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleViewDoctor(doctor._id)}
                          className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                        >
                          👤 Profile
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleBookAppointment(doctor._id)}
                          className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg font-medium"
                        >
                          📅 Book Now
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Enhanced Pagination */}
            {pagination.totalPages > 1 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-12 flex justify-center"
              >
                <div className="flex items-center space-x-2 bg-white rounded-xl shadow-lg p-2">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={!pagination.hasPrev}
                    className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50 transition-colors font-medium"
                  >
                    ← Previous
                  </motion.button>
                  
                  {[...Array(pagination.totalPages)].map((_, i) => (
                    <motion.button
                      key={i + 1}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`px-4 py-2 rounded-lg transition-all font-medium ${
                        currentPage === i + 1
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      {i + 1}
                    </motion.button>
                  ))}
                  
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.totalPages))}
                    disabled={!pagination.hasNext}
                    className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50 transition-colors font-medium"
                  >
                    Next →
                  </motion.button>
                </div>
              </motion.div>
            )}
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="max-w-md mx-auto">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">No Doctors Found</h3>
              <p className="text-gray-600 mb-8">We couldn't find any doctors matching your criteria. Try adjusting your filters or search terms.</p>
              
              <div className="space-y-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={clearFilters}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-xl hover:bg-blue-700 transition-colors font-medium"
                >
                  Clear All Filters
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate('/doctors')}
                  className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                >
                  Browse All Doctors
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
        </motion.div>
      </div>
    </div>
  );
};

export default Doctors;