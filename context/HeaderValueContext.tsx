// src/context/HeaderValueContext.tsx
"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

type HeaderValueContextType = {
  value: string;
  setValue: (val: string) => void;
};

const HeaderValueContext = createContext<HeaderValueContextType | undefined>(undefined);

export const useHeaderValue = (): HeaderValueContextType => {
  const context = useContext(HeaderValueContext);
  if (!context) {
    throw new Error("useHeaderValue must be used within a HeaderValueProvider");
  }
  return context;
};

type Props = {
  children: ReactNode;
};

export const HeaderValueProvider: React.FC<Props> = ({ children }) => {
  const [value, setValue] = useState<string>("");

  return (
    <HeaderValueContext.Provider value={{ value, setValue }}>
      {children}
    </HeaderValueContext.Provider>
  );
};
