"use client";

import * as React from "react";
import {
  Menu,
  MenuItem,
  MenuList,
  Checkbox,
  Radio,
  FormControlLabel,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
  Box,
  MenuProps,
} from "@mui/material";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";

// Context for managing dropdown state
interface DropdownContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  anchorEl: HTMLElement | null;
  setAnchorEl: (element: HTMLElement | null) => void;
}

const DropdownContext = React.createContext<DropdownContextValue | null>(null);

// Context for managing submenu state
interface SubMenuContextValue {
  subMenuAnchorEl: HTMLElement | null;
  setSubMenuAnchorEl: (element: HTMLElement | null) => void;
  subMenuOpen: boolean;
  setSubMenuOpen: (open: boolean) => void;
}

const SubMenuContext = React.createContext<SubMenuContextValue | null>(null);

function DropdownMenu({
  children,
  ...props
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);

  const contextValue = React.useMemo(
    () => ({ open, setOpen, anchorEl, setAnchorEl }),
    [open, anchorEl]
  );

  return (
    <DropdownContext.Provider value={contextValue}>
      <Box data-slot="dropdown-menu" {...props}>
        {children}
      </Box>
    </DropdownContext.Provider>
  );
}

function DropdownMenuPortal({
  children,
  ...props
}: {
  children: React.ReactNode;
}) {
  return (
    <Box data-slot="dropdown-menu-portal" {...props}>
      {children}
    </Box>
  );
}

function DropdownMenuTrigger({
  children,
  asChild,
  onClick,
  ...props
}: {
  children: React.ReactNode;
  asChild?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
} & Omit<React.ComponentProps<'button'>, 'onClick'>) {
  const context = React.useContext(DropdownContext);
  if (!context) throw new Error("DropdownMenuTrigger must be used within DropdownMenu");

  const { setOpen, setAnchorEl } = context;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    setOpen(true);
    onClick?.(event);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onClick: handleClick,
      "data-slot": "dropdown-menu-trigger",
    });
  }

  return (
    <button
      data-slot="dropdown-menu-trigger"
      style={{
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        padding: 0,
        margin: 0,
      }}
      {...props}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}

function DropdownMenuContent({
  children,
  sideOffset = 4,
  sx,
  ...props
}: {
  children: React.ReactNode;
  sideOffset?: number;
  sx?: any;
} & Partial<MenuProps>) {
  const context = React.useContext(DropdownContext);
  if (!context) throw new Error("DropdownMenuContent must be used within DropdownMenu");

  const { open, setOpen, anchorEl, setAnchorEl } = context;

  const handleClose = () => {
    setOpen(false);
    setAnchorEl(null);
  };

  return (
    <Menu
      data-slot="dropdown-menu-content"
      open={open}
      onClose={handleClose}
      anchorEl={anchorEl}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
      sx={{
        '& .MuiPaper-root': {
          minWidth: '8rem',
          maxHeight: 'var(--radix-dropdown-menu-content-available-height, 80vh)',
          mt: sideOffset / 8,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: 3,
          ...sx,
        },
        ...sx,
      }}
      {...props}
    >
      <MenuList dense sx={{ py: 0.5 }}>
        {children}
      </MenuList>
    </Menu>
  );
}

function DropdownMenuGroup({
  children,
  ...props
}: {
  children: React.ReactNode;
}) {
  return (
    <Box data-slot="dropdown-menu-group" {...props}>
      {children}
    </Box>
  );
}

function DropdownMenuItem({
  children,
  inset,
  variant = "default",
  disabled,
  onClick,
  sx,
  ...props
}: {
  children: React.ReactNode;
  inset?: boolean;
  variant?: "default" | "destructive";
  disabled?: boolean;
  onClick?: (event: React.MouseEvent) => void;
  sx?: any;
}) {
  const context = React.useContext(DropdownContext);

  const handleClick = (event: React.MouseEvent) => {
    onClick?.(event);
    context?.setOpen(false);
    context?.setAnchorEl(null);
  };

  return (
    <MenuItem
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      disabled={disabled}
      onClick={handleClick}
      sx={{
        px: 2,
        py: 1.5,
        minHeight: 'auto',
        fontSize: '0.875rem',
        borderRadius: 0.75,
        mx: 0.5,
        ...(inset && { pl: 4 }),
        ...(variant === 'destructive' && {
          color: 'error.main',
          '&:hover': {
            backgroundColor: 'error.light',
            color: 'error.contrastText',
          },
          '& .MuiSvgIcon-root': {
            color: 'error.main',
          },
        }),
        '& .MuiSvgIcon-root': {
          width: 16,
          height: 16,
          mr: 1,
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </MenuItem>
  );
}

function DropdownMenuCheckboxItem({
  children,
  checked,
  onCheckedChange,
  disabled,
  sx,
  ...props
}: {
  children: React.ReactNode;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  sx?: any;
}) {
  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    onCheckedChange?.(!checked);
  };

  return (
    <MenuItem
      data-slot="dropdown-menu-checkbox-item"
      disabled={disabled}
      onClick={handleClick}
      sx={{
        px: 2,
        py: 1.5,
        minHeight: 'auto',
        fontSize: '0.875rem',
        borderRadius: 0.75,
        mx: 0.5,
        ...sx,
      }}
      {...props}
    >
      <ListItemIcon sx={{ minWidth: 28, mr: 1 }}>
        {checked && <CheckIcon size={16} />}
      </ListItemIcon>
      <ListItemText primary={children} />
    </MenuItem>
  );
}

function DropdownMenuRadioGroup({
  children,
  value,
  onValueChange,
  ...props
}: {
  children: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Box data-slot="dropdown-menu-radio-group" {...props}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, {
            radioGroupValue: value,
            onRadioGroupValueChange: onValueChange,
          } as any);
        }
        return child;
      })}
    </Box>
  );
}

function DropdownMenuRadioItem({
  children,
  value,
  radioGroupValue,
  onRadioGroupValueChange,
  disabled,
  sx,
  ...props
}: {
  children: React.ReactNode;
  value?: string;
  radioGroupValue?: string;
  onRadioGroupValueChange?: (value: string) => void;
  disabled?: boolean;
  sx?: any;
}) {
  const isChecked = value === radioGroupValue;

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    if (value) {
      onRadioGroupValueChange?.(value);
    }
  };

  return (
    <MenuItem
      data-slot="dropdown-menu-radio-item"
      disabled={disabled}
      onClick={handleClick}
      sx={{
        px: 2,
        py: 1.5,
        minHeight: 'auto',
        fontSize: '0.875rem',
        borderRadius: 0.75,
        mx: 0.5,
        ...sx,
      }}
      {...props}
    >
      <ListItemIcon sx={{ minWidth: 28, mr: 1 }}>
        {isChecked && <CircleIcon size={8} fill="currentColor" />}
      </ListItemIcon>
      <ListItemText primary={children} />
    </MenuItem>
  );
}

function DropdownMenuLabel({
  children,
  inset,
  sx,
  ...props
}: {
  children: React.ReactNode;
  inset?: boolean;
  sx?: any;
}) {
  return (
    <Typography
      data-slot="dropdown-menu-label"
      data-inset={inset}
      component="div"
      variant="body2"
      sx={{
        px: 2,
        py: 1.5,
        fontWeight: 'medium',
        fontSize: '0.875rem',
        color: 'text.primary',
        ...(inset && { pl: 4 }),
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  );
}

function DropdownMenuSeparator({
  sx,
  ...props
}: {
  sx?: any;
}) {
  return (
    <Divider
      data-slot="dropdown-menu-separator"
      sx={{
        mx: -0.5,
        my: 0.5,
        ...sx,
      }}
      {...props}
    />
  );
}

function DropdownMenuShortcut({
  children,
  sx,
  ...props
}: {
  children: React.ReactNode;
  sx?: any;
}) {
  return (
    <Typography
      data-slot="dropdown-menu-shortcut"
      component="span"
      variant="caption"
      sx={{
        ml: 'auto',
        fontSize: '0.75rem',
        color: 'text.secondary',
        letterSpacing: '0.1em',
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  );
}

function DropdownMenuSub({
  children,
  ...props
}: {
  children: React.ReactNode;
}) {
  const [subMenuAnchorEl, setSubMenuAnchorEl] = React.useState<HTMLElement | null>(null);
  const [subMenuOpen, setSubMenuOpen] = React.useState(false);

  const contextValue = React.useMemo(
    () => ({ subMenuAnchorEl, setSubMenuAnchorEl, subMenuOpen, setSubMenuOpen }),
    [subMenuAnchorEl, subMenuOpen]
  );

  return (
    <SubMenuContext.Provider value={contextValue}>
      <Box data-slot="dropdown-menu-sub" {...props}>
        {children}
      </Box>
    </SubMenuContext.Provider>
  );
}

function DropdownMenuSubTrigger({
  children,
  inset,
  disabled,
  sx,
  ...props
}: {
  children: React.ReactNode;
  inset?: boolean;
  disabled?: boolean;
  sx?: any;
}) {
  const subContext = React.useContext(SubMenuContext);
  if (!subContext) throw new Error("DropdownMenuSubTrigger must be used within DropdownMenuSub");

  const { setSubMenuAnchorEl, setSubMenuOpen } = subContext;

  const handleMouseEnter = (event: React.MouseEvent<HTMLElement>) => {
    setSubMenuAnchorEl(event.currentTarget);
    setSubMenuOpen(true);
  };

  const handleMouseLeave = () => {
    setSubMenuOpen(false);
    setSubMenuAnchorEl(null);
  };

  return (
    <MenuItem
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      sx={{
        px: 2,
        py: 1.5,
        minHeight: 'auto',
        fontSize: '0.875rem',
        borderRadius: 0.75,
        mx: 0.5,
        ...(inset && { pl: 4 }),
        ...sx,
      }}
      {...props}
    >
      <ListItemText primary={children} />
      <ChevronRightIcon size={16} style={{ marginLeft: 'auto' }} />
    </MenuItem>
  );
}

function DropdownMenuSubContent({
  children,
  sx,
  ...props
}: {
  children: React.ReactNode;
  sx?: any;
} & Partial<MenuProps>) {
  const subContext = React.useContext(SubMenuContext);
  if (!subContext) throw new Error("DropdownMenuSubContent must be used within DropdownMenuSub");

  const { subMenuOpen, setSubMenuOpen, subMenuAnchorEl } = subContext;

  const handleClose = () => {
    setSubMenuOpen(false);
  };

  return (
    <Menu
      data-slot="dropdown-menu-sub-content"
      open={subMenuOpen}
      onClose={handleClose}
      anchorEl={subMenuAnchorEl}
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
      sx={{
        '& .MuiPaper-root': {
          minWidth: '8rem',
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: 3,
          ...sx,
        },
        ...sx,
      }}
      {...props}
    >
      <MenuList dense sx={{ py: 0.5 }}>
        {children}
      </MenuList>
    </Menu>
  );
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
