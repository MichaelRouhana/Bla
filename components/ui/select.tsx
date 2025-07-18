"use client";

import * as React from "react";
import {
  Select as MuiSelect,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
} from "@mui/material";
import { ExpandMore } from "@mui/icons-material";

// Context to manage select state and configuration
interface SelectContextType {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "default";
  disabled?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
  triggerProps?: any;
  items: Array<{ value: string; children: React.ReactNode; disabled?: boolean }>;
  setItems: React.Dispatch<React.SetStateAction<Array<{ value: string; children: React.ReactNode; disabled?: boolean }>>>;
}

const SelectContext = React.createContext<SelectContextType | null>(null);

function Select({
  children,
  value,
  onValueChange,
  disabled,
  name,
  defaultValue,
  ...props
}: {
  children: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  defaultValue?: string;
}) {
  const [items, setItems] = React.useState<Array<{ value: string; children: React.ReactNode; disabled?: boolean }>>([]);
  const [internalValue, setInternalValue] = React.useState(defaultValue || "");
  
  const currentValue = value !== undefined ? value : internalValue;

  const contextValue: SelectContextType = {
    value: currentValue,
    onValueChange: (newValue: string) => {
      if (value === undefined) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);
    },
    disabled,
    name,
    items,
    setItems,
  };

  return (
    <SelectContext.Provider value={contextValue}>
      {children}
    </SelectContext.Provider>
  );
}

function SelectGroup({ children, ...props }: { children: React.ReactNode }) {
  return <div {...props}>{children}</div>;
}

function SelectValue({ placeholder, ...props }: { placeholder?: string }) {
  const context = React.useContext(SelectContext);
  if (context) {
    context.placeholder = placeholder;
  }
  return null; // This component doesn't render anything - it just configures the select
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: {
  className?: string;
  size?: "sm" | "default";
  children?: React.ReactNode;
  "aria-label"?: string;
}) {
  const context = React.useContext(SelectContext);
  if (!context) {
    throw new Error("SelectTrigger must be used within a Select component");
  }

  // Store trigger props in context
  React.useEffect(() => {
    context.triggerProps = { size, ...props };
  }, [size, props, context]);

  const handleChange = (event: SelectChangeEvent<string>) => {
    context.onValueChange?.(event.target.value);
  };

  const selectedItem = context.items.find(item => item.value === context.value);
  const displayValue = selectedItem ? selectedItem.children : (context.placeholder || "");

  return (
    <FormControl 
      size={size === "sm" ? "small" : "medium"}
      disabled={context.disabled}
      sx={{ 
        minWidth: 160,
        '& .MuiOutlinedInput-root': {
          height: size === "sm" ? 32 : 36,
        }
      }}
    >
      <MuiSelect
        value={context.value || ""}
        onChange={handleChange}
        displayEmpty
        IconComponent={ExpandMore}
        disabled={context.disabled}
        name={context.name}
        aria-label={props["aria-label"]}
        sx={{
          '& .MuiSelect-select': {
            display: 'flex',
            alignItems: 'center',
            fontSize: '0.875rem',
            py: size === "sm" ? 0.5 : 1,
          },
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(0, 0, 0, 0.23)',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(0, 0, 0, 0.87)',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: 'primary.main',
            borderWidth: 2,
          },
        }}
        renderValue={(value) => {
          if (!value) {
            return (
              <span style={{ color: 'rgba(0, 0, 0, 0.6)' }}>
                {context.placeholder}
              </span>
            );
          }
          const item = context.items.find(item => item.value === value);
          return item ? item.children : value;
        }}
      >
        {context.items.map((item) => (
          <MenuItem 
            key={item.value} 
            value={item.value}
            disabled={item.disabled}
            sx={{
              fontSize: '0.875rem',
              minHeight: 'auto',
              py: 1.5,
            }}
          >
            {item.children}
          </MenuItem>
        ))}
      </MuiSelect>
    </FormControl>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}: {
  className?: string;
  children: React.ReactNode;
  position?: string;
}) {
  // This component processes its children to extract SelectItem components
  React.useEffect(() => {
    const context = React.useContext(SelectContext);
    if (!context) return;

    const items: Array<{ value: string; children: React.ReactNode; disabled?: boolean }> = [];
    
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child) && child.type === SelectItem) {
        // Type assertion after validation to access props safely
        const selectItemProps = child.props as {
          value: string;
          children: React.ReactNode;
          disabled?: boolean;
        };
        
        items.push({
          value: selectItemProps.value,
          children: selectItemProps.children,
          disabled: selectItemProps.disabled,
        });
      }
    });
    
    context.setItems(items);
  }, [children]);

  return null; // This component doesn't render anything - it just processes children
}

function SelectLabel({
  className,
  children,
  ...props
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div 
      style={{ 
        padding: '6px 16px',
        fontSize: '0.75rem',
        color: 'rgba(0, 0, 0, 0.6)',
        fontWeight: 500,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

function SelectItem({
  className,
  children,
  value,
  disabled,
  ...props
}: {
  className?: string;
  children: React.ReactNode;
  value: string;
  disabled?: boolean;
}) {
  // This component is processed by SelectContent and doesn't render directly
  return null;
}

function SelectSeparator({
  className,
  ...props
}: {
  className?: string;
}) {
  return (
    <hr 
      style={{
        margin: '4px 0',
        border: 'none',
        borderTop: '1px solid rgba(0, 0, 0, 0.12)',
      }}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: {
  className?: string;
}) {
  // MUI Select handles scrolling automatically
  return null;
}

function SelectScrollDownButton({
  className,
  ...props
}: {
  className?: string;
}) {
  // MUI Select handles scrolling automatically
  return null;
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
