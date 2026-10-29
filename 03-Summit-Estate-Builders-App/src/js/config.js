/**
 * @file config.js
 * Database & Environment Configuration for Summit Estate & Builders
 */

export const TURSO_CONFIG = {
  url: import.meta.env?.VITE_TURSO_DATABASE_URL || 'https://summit-estate-db-summitestatebuilders-droid.aws-ap-south-1.turso.io',
  token: import.meta.env?.VITE_TURSO_AUTH_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTEzNzA3OTYsImlkIjoiMDFhMTE2MDMtMWUwMS03MmJlLWFmNTktZDM3OGE2NjE3ZWM0Iiwia2lkIjoiMXVwX1pZRk5WYW5nemM2d3I4WGlFNUpEYm9zajBYNzRzS050UDJJbFJ1USIsInJpZCI6IjA4M2M4MTI4LTIzMDMtNDE1My04NWQ5LTUzMGJhODQzMDc1YSJ9.3NxMjoJNWt_-BxzOREyrzvnVvmiHH0d1UOJBstk0Lu-7qVji0hYLtDTjN_2oyjMBXvbYKzotBV6q9tfNurSbAQ'
};
