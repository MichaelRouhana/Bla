"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
} from "@mui/material";
import { toast } from "@/components/ui/sonner";
import axios from "axios";

interface ConfigurationFormProps {
  onSubmitted: () => void;
}

const languages = ["en", "fr", "de", "nl", "it", "es", "da", "cs"];
const languageLabels = {
  en: "English",
  fr: "French", 
  de: "German",
  nl: "Dutch",
  it: "Italian",
  es: "Spanish",
  da: "Danish",
  cs: "Czech"
};

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "-");
}

export default function ConfigurationForm({ onSubmitted }: ConfigurationFormProps) {
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeKey(keyInput);

    if (!normalized || !valueInput.trim()) {
      toast.error("Please enter a key and value");
      return;
    }

    setIsSubmitting(true);
    
    try {
      await axios.post(`/api/description-expressions`, {
        key: normalized,
        label: keyInput,
        language: selectedLanguage,
        value: valueInput,
      });
      toast.success("Saved");
      setValueInput("");
      setKeyInput("");
      onSubmitted();
    } catch (error) {
      toast.error("Failed to save");
      console.error("Error saving expression:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Paper 
      elevation={1} 
      sx={{ 
        p: 3, 
        mb: 3,
        borderRadius: 2,
        backgroundColor: 'var(--card)',
        border: '1px solid var(--border)',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
      }}
    >
      <Typography 
        variant="h6" 
        sx={{ 
          mb: 3, 
          fontWeight: 600,
          color: 'var(--foreground)'
        }}
      >
        Add New Word or Expression
      </Typography>
      
      <Box 
        component="form" 
        onSubmit={handleSubmit}
        sx={{ 
          display: 'flex', 
          gap: 2, 
          alignItems: 'flex-end',
          flexWrap: { xs: 'wrap', md: 'nowrap' }
        }}
      >
        <TextField
          label="Expression key"
          placeholder="e.g. elevate-your-style"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          fullWidth
          required
          sx={{ minWidth: { xs: '100%', md: 240 } }}
        />

        <FormControl sx={{ minWidth: { xs: '100%', md: 150 }, flexShrink: 0 }}>
          <InputLabel>Language</InputLabel>
          <Select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            label="Language"
          >
            {languages.map((lang) => (
              <MenuItem key={lang} value={lang}>
                {languageLabels[lang as keyof typeof languageLabels]}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Value"
          placeholder="Enter value in selected language"
          value={valueInput}
          onChange={(e) => setValueInput(e.target.value)}
          fullWidth
          required
          sx={{ minWidth: { xs: '100%', md: 260 } }}
        />
        
        <Button 
          type="submit"
          variant="contained" 
          disabled={!keyInput.trim() || !valueInput.trim() || isSubmitting}
          sx={{ 
            minWidth: { xs: '100%', md: 100 },
            height: 56,
            fontWeight: 600,
          }}
        >
          {isSubmitting ? 'Saving...' : 'Add'}
        </Button>
      </Box>
    </Paper>
  );
} 