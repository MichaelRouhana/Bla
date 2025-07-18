"use client";

import * as React from "react";
import {
  Table as MuiTable,
  TableHead as MuiTableHead,
  TableBody as MuiTableBody,
  TableFooter as MuiTableFooter,
  TableRow as MuiTableRow,
  TableCell as MuiTableCell,
  TableContainer,
  Paper,
} from "@mui/material";

function Table({ sx, ...props }: React.ComponentProps<typeof MuiTable> & { sx?: object }) {
  return (
    <TableContainer
      component={Paper}
      sx={{
        position: 'relative',
        width: '100%',
        overflowX: 'auto',
        ...sx
      }}
    >
      <MuiTable
        sx={{
          width: '100%',
          captionSide: 'bottom',
          fontSize: '0.875rem',
          textAlign: 'center',
        }}
        {...props}
      />
    </TableContainer>
  );
}

function TableHeader({ sx, ...props }: React.ComponentProps<typeof MuiTableHead> & { sx?: object }) {
  return (
    <MuiTableHead
      sx={{
        '& tr': {
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
        },
        ...sx
      }}
      {...props}
    />
  );
}

function TableBody({ sx, ...props }: React.ComponentProps<typeof MuiTableBody> & { sx?: object }) {
  return (
    <MuiTableBody
      sx={{
        '& tr:last-child': {
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
        },
        borderLeft: '1px solid',
        borderLeftColor: 'divider',
        ...sx
      }}
      {...props}
    />
  );
}

function TableFooter({ sx, ...props }: React.ComponentProps<typeof MuiTableFooter> & { sx?: object }) {
  return (
    <MuiTableFooter
      sx={{
        backgroundColor: 'action.hover',
        borderTop: '1px solid',
        borderTopColor: 'divider',
        fontWeight: 'medium',
        '& > tr:last-child': {
          borderBottom: 0,
        },
        ...sx
      }}
      {...props}
    />
  );
}

function TableRow({ sx, ...props }: React.ComponentProps<typeof MuiTableRow> & { sx?: object }) {
  return (
    <MuiTableRow
      sx={{
        '&:hover': {
          backgroundColor: 'action.hover',
        },
        '&[data-state="selected"]': {
          backgroundColor: 'action.selected',
        },
        borderBottom: '1px solid',
        borderBottomColor: 'divider',
        transition: 'background-color 0.2s',
        ...sx
      }}
      {...props}
    />
  );
}

function TableHead({ sx, ...props }: React.ComponentProps<typeof MuiTableCell> & { sx?: object }) {
  return (
    <MuiTableCell
      component="th"
      sx={{
        color: 'primary.main',
        height: '2.5rem',
        px: 1,
        verticalAlign: 'middle',
        fontWeight: 'medium',
        whiteSpace: 'nowrap',
        '&:has([role="checkbox"])': {
          pr: 0,
        },
        '& [role="checkbox"]': {
          transform: 'translateY(2px)',
        },
        textAlign: 'center',
        borderBottom: '2px solid',
        borderBottomColor: 'divider',
        ...sx
      }}
      {...props}
    />
  );
}

function TableCell({ sx, ...props }: React.ComponentProps<typeof MuiTableCell> & { sx?: object }) {
  return (
    <MuiTableCell
      sx={{
        p: 1,
        verticalAlign: 'middle',
        whiteSpace: 'nowrap',
        '&:has([role="checkbox"])': {
          pr: 0,
        },
        '& [role="checkbox"]': {
          transform: 'translateY(2px)',
        },
        borderRight: '2px solid',
        borderRightColor: 'divider',
        textAlign: 'left',
        ...sx
      }}
      {...props}
    />
  );
}

function TableCaption({
  sx,
  ...props
}: React.ComponentProps<"caption"> & { sx?: object }) {
  return (
    <caption
      style={{
        color: 'text.secondary',
        marginTop: '1rem',
        fontSize: '0.875rem',
        ...sx
      }}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
