"use client";

import React from "react";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  TableSortLabel,
  Chip,
} from "@mui/material";
import {
  Delete as DeleteIcon,
} from "@mui/icons-material";
import axios from "axios";
import { toast } from "@/components/ui/sonner";

const languages = ["en", "fr", "de", "nl", "it", "es", "da", "cs"] as const;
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

export type ExpressionRow = {
  id: string;
  key: string;
  label?: string | null;
  en?: string | null;
  fr?: string | null;
  de?: string | null;
  nl?: string | null;
  it?: string | null;
  es?: string | null;
  da?: string | null;
  cs?: string | null;
};

interface ConfigurationTableProps {
  rows: ExpressionRow[];
  total: number;
  sortDirection: 'asc' | 'desc';
  onToggleSort: () => void;
  onChanged: () => void;
}

export default function ConfigurationTable({ rows, total, sortDirection, onToggleSort, onChanged }: ConfigurationTableProps) {

  const clearCell = async (rowKey: string, language: typeof languages[number]) => {
    try {
      await axios.delete('/api/description-expressions', { data: { key: rowKey, language } });
      toast.success('Cleared');
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error('Failed to clear');
    }
  };

  const deleteRow = async (rowKey: string) => {
    try {
      await axios.delete('/api/description-expressions', { data: { key: rowKey } });
      toast.success('Row deleted');
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete row');
    }
  };

  return (
    <Paper elevation={1} sx={{ borderRadius: 2, backgroundColor: 'background.paper', overflow: 'auto' }}>
      <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Existing Expressions</Typography>
        <Chip label={`${total} entries`} size="small" color="primary" variant="outlined" />
      </Box>

      <TableContainer>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, minWidth: 220 }}>
                <TableSortLabel
                  active
                  direction={sortDirection}
                  onClick={onToggleSort}
                >
                  Expression key
                </TableSortLabel>
              </TableCell>
              {languages.map((lang) => (
                <TableCell key={lang} sx={{ fontWeight: 600, textAlign: 'center', minWidth: 140 }}>
                  {languageLabels[lang]}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={languages.length + 1} sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                  No expressions found.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell sx={{ fontWeight: 500 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.label || row.key}</Typography>
                      <IconButton size="small" color="error" onClick={() => deleteRow(row.key)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </TableCell>
                  {languages.map((lang) => {
                    const value = row[lang];
                    return (
                      <TableCell key={lang} sx={{ textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ whiteSpace: 'normal', wordBreak: 'break-word', minHeight: 20 }}>
                            {value || '—'}
                          </Typography>
                          {value ? (
                            <IconButton size="small" color="error" onClick={() => clearCell(row.key, lang)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          ) : null}
                        </Box>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
} 