import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface User {
  email: string;
  role: 'HR' | 'Employee';
  empId?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, role: 'HR' | 'Employee', empId?: string) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // This effect now simply ensures there's no loading state on initial mount.
  // It no longer checks localStorage for a user, forcing a fresh start.
  useEffect(() => {
    setIsLoading(false);
  }, []);

  const login = (email: string, role: 'HR' | 'Employee', empId?: string) => {
    const newUser: User = { email, role };
    if (role === 'Employee' && empId) {
      newUser.empId = empId;
    }
    // Set the user in the component's state. Does NOT save to localStorage.
    setUser(newUser);
  };

  const logout = () => {
    // Clear the user from the component's state.
    setUser(null);
    // Note: Per previous requirements, we are NOT clearing payslipData here.
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};