// src/RoutingContext.js
import { createContext, useState, useContext } from 'react';

// 1. Create the context
const RoutingContext = createContext();

// 2. Create a "Provider" component
export function RoutingProvider({ children }) {
  const [isRouting, setIsRouting] = useState(false);
  const [eta, setEta] = useState("");
  const [distance, setDistance] = useState(0); // in miles

  // This is the function the "Stop" button will call
  const stopRouting = () => {
    setIsRouting(false);
    setEta("");
    setDistance(0);
  };

  const value = {
    isRouting,
    setIsRouting,
    eta,
    setEta,
    distance,
    setDistance,
    stopRouting,
  };

  return (
    <RoutingContext.Provider value={value}>
      {children}
    </RoutingContext.Provider>
  );
}

// 3. Create a custom "hook" to easily use the context
export function useRouting() {
  return useContext(RoutingContext);
}