import api from '@/core/api/client';

export const projectService = {
  getProjects: async (params = {}) => {
    const res = await api.get('/projects', { params });
    if (res.data.data && res.data.data.docs) {
      return res.data.data.docs;
    }
    return res.data.data || [];
  },

  getProjectById: async (id) => {
    const res = await api.get(`/projects/${id}`);
    return res.data.data;
  },

  createProject: async (projectData) => {
    const res = await api.post('/projects', projectData);
    return res.data;
  },

  updateProject: async (id, projectData) => {
    const res = await api.put(`/projects/${id}`, projectData);
    return res.data;
  },

  deleteProject: async (id) => {
    const res = await api.delete(`/projects/${id}`);
    return res.data;
  },
};
