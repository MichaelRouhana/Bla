"use client";

import * as React from "react";
import {
  Box,
  TextField,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Typography,
  Divider,
  InputAdornment,
  useTheme,
} from "@mui/material";
import { Search as SearchIcon } from "@mui/icons-material";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Create a context for command state management
const CommandContext = React.createContext<{
  search: string;
  setSearch: (value: string) => void;
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
  items: Array<{ id: string; disabled?: boolean }>;
  setItems: (items: Array<{ id: string; disabled?: boolean }>) => void;
}>({
  search: "",
  setSearch: () => {},
  selectedIndex: -1,
  setSelectedIndex: () => {},
  items: [],
  setItems: () => {},
});

function Command({
  sx,
  children,
  ...props
}: {
  sx?: any;
  children?: React.ReactNode;
  onValueChange?: (value: string) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [selectedIndex, setSelectedIndex] = React.useState(-1);
  const [items, setItems] = React.useState<Array<{ id: string; disabled?: boolean }>>([]);
  const theme = useTheme();

  const handleSearchChange = (value: string) => {
    setSearch(value);
    props.onValueChange?.(value);
  };

  return (
    <CommandContext.Provider
      value={{
        search,
        setSearch: handleSearchChange,
        selectedIndex,
        setSelectedIndex,
        items,
        setItems,
      }}
    >
      <Box
        data-slot="command"
        sx={{
          backgroundColor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          display: 'flex',
          height: '100%',
          width: '100%',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 1,
          ...sx,
        }}
        {...props}
      >
        {children}
      </Box>
    </CommandContext.Provider>
  );
}

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  title?: string;
  description?: string;
}) {
  return (
    <Dialog {...props}>
      <DialogHeader sx={{ position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent sx={{ overflow: 'hidden', padding: 0 }}>
        <Command sx={{ 
          '& .MuiListSubheader-root': {
            color: 'text.secondary',
            px: 2,
            py: 1.5,
            fontSize: '0.75rem',
            fontWeight: 500,
          },
          '& .MuiListItem-root': {
            px: 2,
            py: 1.5,
          }
        }}>
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandInput({
  sx,
  placeholder = "Type to search...",
  value,
  onChange,
  ...props
}: {
  sx?: any;
  placeholder?: string;
  value?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const { search, setSearch } = React.useContext(CommandContext);
  const theme = useTheme();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;
    setSearch(newValue);
    onChange?.(event);
  };

  return (
    <Box
      data-slot="command-input-wrapper"
      sx={{
        display: 'flex',
        height: 48,
        alignItems: 'center',
        gap: 2,
        borderBottom: `1px solid ${theme.palette.divider}`,
        px: 3,
      }}
    >
      <TextField
        data-slot="command-input"
        fullWidth
        variant="standard"
        placeholder={placeholder}
        value={value ?? search}
        onChange={handleChange}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ fontSize: 16, opacity: 0.5 }} />
            </InputAdornment>
          ),
          disableUnderline: true,
        }}
        sx={{
          '& .MuiInput-input': {
            py: 1.5,
            fontSize: '0.875rem',
            '&::placeholder': {
              color: 'text.secondary',
              opacity: 1,
            },
          },
          '& .MuiInput-input:disabled': {
            cursor: 'not-allowed',
            opacity: 0.5,
          },
        }}
        {...props}
      />
    </Box>
  );
}

function CommandList({
  sx,
  children,
  ...props
}: {
  sx?: any;
  children?: React.ReactNode;
}) {
  return (
    <Box
      data-slot="command-list"
      sx={{
        maxHeight: 300,
        scrollPaddingY: 1,
        overflowX: 'hidden',
        overflowY: 'auto',
        ...sx,
      }}
      {...props}
    >
      <List disablePadding>
        {children}
      </List>
    </Box>
  );
}

function CommandEmpty({
  children = "No results found.",
  sx,
  ...props
}: {
  children?: React.ReactNode;
  sx?: any;
}) {
  return (
    <Box
      data-slot="command-empty"
      sx={{
        py: 6,
        textAlign: 'center',
        ...sx,
      }}
      {...props}
    >
      <Typography variant="body2">
        {children}
      </Typography>
    </Box>
  );
}

function CommandGroup({
  heading,
  children,
  sx,
  ...props
}: {
  heading?: string;
  children?: React.ReactNode;
  sx?: any;
}) {
  return (
    <Box
      data-slot="command-group"
      sx={{
        color: 'text.primary',
        overflow: 'hidden',
        p: 1,
        ...sx,
      }}
      {...props}
    >
      {heading && (
        <ListSubheader
          disableSticky
          sx={{
            color: 'text.secondary',
            px: 2,
            py: 1.5,
            fontSize: '0.75rem',
            fontWeight: 500,
            backgroundColor: 'transparent',
          }}
        >
          {heading}
        </ListSubheader>
      )}
      {children}
    </Box>
  );
}

function CommandSeparator({
  sx,
  ...props
}: {
  sx?: any;
}) {
  return (
    <Divider
      data-slot="command-separator"
      sx={{
        mx: -1,
        ...sx,
      }}
      {...props}
    />
  );
}

function CommandItem({
  children,
  onSelect,
  disabled = false,
  value,
  sx,
  ...props
}: {
  children?: React.ReactNode;
  onSelect?: (value: string) => void;
  disabled?: boolean;
  value?: string;
  sx?: any;
}) {
  const theme = useTheme();

  const handleClick = () => {
    if (!disabled && onSelect && value) {
      onSelect(value);
    }
  };

  return (
    <ListItem
      disablePadding
      data-slot="command-item"
      sx={{ ...sx }}
      {...props}
    >
      <ListItemButton
        onClick={handleClick}
        disabled={disabled}
        sx={{
          position: 'relative',
          display: 'flex',
          cursor: disabled ? 'default' : 'pointer',
          alignItems: 'center',
          gap: 2,
          borderRadius: 0.5,
          px: 2,
          py: 1.5,
          fontSize: '0.875rem',
          userSelect: 'none',
          '&:hover': {
            backgroundColor: theme.palette.action.hover,
          },
          '&.Mui-disabled': {
            pointerEvents: 'none',
            opacity: 0.5,
          },
          '& .MuiSvgIcon-root': {
            pointerEvents: 'none',
            flexShrink: 0,
            fontSize: 16,
            color: 'text.secondary',
          },
        }}
      >
        {children}
      </ListItemButton>
    </ListItem>
  );
}

function CommandShortcut({
  children,
  sx,
  ...props
}: {
  children?: React.ReactNode;
  sx?: any;
}) {
  return (
    <Typography
      component="span"
      data-slot="command-shortcut"
      variant="caption"
      sx={{
        color: 'text.secondary',
        ml: 'auto',
        fontSize: '0.75rem',
        letterSpacing: 'wider',
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  );
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
