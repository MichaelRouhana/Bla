"use client";

import * as React from "react";
import { Autocomplete, TextField, Typography, Box } from "@mui/material";

interface boxFormat {
  value: string;
  label: string;
}

interface ComboBoxProps {
  list: { value: string; label: string }[];
  label: string;
  text: string;
  value?: boxFormat | null;
  onSelect: (client: boxFormat) => void;
}

const Combobox: React.FC<ComboBoxProps> = ({ list, label, text, value, onSelect }) => {
  const [selectedItem, setSelectedItem] = React.useState<boxFormat | null>(
    value || null
  );

  // Update internal state when value prop changes
  React.useEffect(() => {
    setSelectedItem(value || null);
  }, [value]);

  return (
    <Box>
      <Typography 
        variant="body2" 
        component="label" 
        sx={{ 
          display: 'block', 
          fontWeight: 500, 
          mb: 1,
          color: "var(--foreground)"
        }}
      >
        {text}
      </Typography>
      <Autocomplete
        options={list}
        getOptionLabel={(option) => option.label}
        value={selectedItem}
        onChange={(event, newValue) => {
          setSelectedItem(newValue);
          if (newValue) {
            onSelect(newValue);
          }
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={`Search ${label}`}
            variant="outlined"
            fullWidth
            sx={{
              "& .MuiInputLabel-root": {
                color: "var(--foreground)",
              },
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--input)",
                "& fieldset": {
                  borderColor: "var(--border)",
                },
                "&:hover fieldset": {
                  borderColor: "var(--ring)",
                },
                "&.Mui-focused fieldset": {
                  borderColor: "var(--ring)",
                },
                "& input": {
                  color: "var(--foreground)",
                },
                "& input::placeholder": {
                  color: "var(--muted-foreground)",
                  opacity: 0.7,
                },
              },
              "& .MuiAutocomplete-popupIndicator": {
                color: "var(--foreground)",
              },
              "& .MuiAutocomplete-clearIndicator": {
                color: "var(--foreground)",
              },
            }}
          />
        )}
        noOptionsText={`No ${label.toLowerCase()} found.`}
        fullWidth
        isOptionEqualToValue={(option, value) => option.value === value.value}
        slotProps={{
          paper: {
            sx: {
              backgroundColor: "var(--popover)",
              color: "var(--popover-foreground)",
              "& .MuiAutocomplete-option": {
                "&:hover": {
                  backgroundColor: "var(--accent)",
                },
                "&[data-focus='true']": {
                  backgroundColor: "var(--accent)",
                },
              },
            },
          },
        }}
      />
    </Box>
  );
};

export default Combobox;
