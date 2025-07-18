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
  onSelect: (client: boxFormat) => void;
}

const Combobox: React.FC<ComboBoxProps> = ({ list, label, text, onSelect }) => {
  const [selectedItem, setSelectedItem] = React.useState<boxFormat | null>(
    null
  );

  return (
    <Box>
      <Typography 
        variant="body2" 
        component="label" 
        sx={{ 
          display: 'block', 
          fontWeight: 500, 
          mb: 1 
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
          />
        )}
        noOptionsText={`No ${label.toLowerCase()} found.`}
        fullWidth
        isOptionEqualToValue={(option, value) => option.value === value.value}
      />
    </Box>
  );
};

export default Combobox;
