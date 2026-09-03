import React, { useEffect, createContext } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/modules/auth/context/AuthContext';

export const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;

    // Use environment variable for WebSocket URL, or fallback
    const wsURL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';
    const socket = io(wsURL, {
      query: { userId: user._id },
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('Connected to Real-time Socket Server');
    });

    socket.on('db_changed', (event) => {
      const { entity, id } = event;
      
      // Invalidate specific queries based on the entity that changed
      if (entity === 'Operation' || entity === 'BudgetLine') {
        queryClient.invalidateQueries({ queryKey: ['finance'] });
        queryClient.invalidateQueries({ queryKey: ['operations'] });
        queryClient.invalidateQueries({ queryKey: ['budgetLines'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
      } else if (entity === 'Tranche') {
        queryClient.invalidateQueries({ queryKey: ['tranches'] });
        queryClient.invalidateQueries({ queryKey: ['trancheAllocations'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
      } else if (entity === 'Project') {
        queryClient.invalidateQueries({ queryKey: ['projects'] });
        if (id) queryClient.invalidateQueries({ queryKey: ['project', id.toString()] });
      } else if (entity === 'Category') {
        queryClient.invalidateQueries({ queryKey: ['categories'] });
      } else if (entity === 'Beneficiary') {
        queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user, queryClient]);

  return (
    <SocketContext.Provider value={{}}>
      {children}
    </SocketContext.Provider>
  );
};
