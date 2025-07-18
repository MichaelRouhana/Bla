"use client";

import * as React from "react";
import {
  Accordion as MuiAccordion,
  AccordionSummary as MuiAccordionSummary,
  AccordionDetails as MuiAccordionDetails,
  Box,
  Typography,
} from "@mui/material";
import { ChevronDownIcon } from "lucide-react";

// Context for managing accordion state
interface AccordionContextType {
  expanded: string | false;
  onChange: (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => void;
}

const AccordionContext = React.createContext<AccordionContextType | null>(null);

function Accordion({
  children,
  type = "single",
  ...props
}: {
  children: React.ReactNode;
  type?: "single" | "multiple";
} & Record<string, any>) {
  const [expanded, setExpanded] = React.useState<string | false>(false);

  const handleChange = (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : false);
  };

  return (
    <AccordionContext.Provider value={{ expanded, onChange: handleChange }}>
      <Box sx={{ ...props.sx }}>
        {children}
      </Box>
    </AccordionContext.Provider>
  );
}

function AccordionItem({
  value,
  children,
  ...props
}: {
  value: string;
  children: React.ReactNode;
} & Record<string, any>) {
  const context = React.useContext(AccordionContext);
  const [triggerContent, setTriggerContent] = React.useState<React.ReactNode>(null);
  const [contentChildren, setContentChildren] = React.useState<React.ReactNode>(null);

  if (!context) {
    throw new Error("AccordionItem must be used within an Accordion");
  }

      // Process children to separate trigger and content
    React.useEffect(() => {
      const processChildren = (children: React.ReactNode) => {
        let trigger: React.ReactNode = null;
        let content: React.ReactNode = null;

        React.Children.forEach(children, (child) => {
          if (React.isValidElement(child)) {
            if (child.type === AccordionTrigger) {
              trigger = (child.props as { children: React.ReactNode }).children;
            } else if (child.type === AccordionContent) {
              content = (child.props as { children: React.ReactNode }).children;
            }
          }
        });

        setTriggerContent(trigger);
        setContentChildren(content);
      };

      processChildren(children);
    }, [children]);

  return (
    <MuiAccordion
      expanded={context.expanded === value}
      onChange={context.onChange(value)}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        '&:not(:last-child)': {
          borderBottom: 0,
        },
        '&::before': {
          display: 'none',
        },
        boxShadow: 'none',
        ...props.sx,
      }}
      {...props}
    >
      <MuiAccordionSummary
        expandIcon={
          <ChevronDownIcon 
            style={{ 
              width: 16, 
              height: 16,
              color: 'rgba(0, 0, 0, 0.6)',
              transition: 'transform 200ms',
            }} 
          />
        }
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          borderRadius: 1,
          py: 2,
          textAlign: 'left',
          fontSize: '0.875rem',
          fontWeight: 500,
          transition: 'all 0.2s',
          outline: 'none',
          minHeight: 'auto',
          '&:focus-visible': {
            ring: 3,
            ringColor: 'primary.main',
            ringOpacity: 0.5,
            borderColor: 'primary.main',
          },
          '&.Mui-disabled': {
            pointerEvents: 'none',
            opacity: 0.5,
          },
          '& .MuiAccordionSummary-expandIconWrapper': {
            transform: 'translateY(2px)',
          },
          '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': {
            transform: 'translateY(2px) rotate(180deg)',
          },
          '& .MuiAccordionSummary-content': {
            margin: 0,
          },
        }}
      >
        <Typography component="div" sx={{ flex: 1 }}>
          {triggerContent}
        </Typography>
      </MuiAccordionSummary>
      <MuiAccordionDetails
        sx={{
          fontSize: '0.875rem',
          pt: 0,
          pb: 2,
        }}
      >
        <Box>{contentChildren}</Box>
      </MuiAccordionDetails>
    </MuiAccordion>
  );
}

function AccordionTrigger({
  children,
  ...props
}: {
  children: React.ReactNode;
} & Record<string, any>) {
  // This component is processed by AccordionItem
  // It doesn't render directly, just provides content
  return null;
}

function AccordionContent({
  children,
  ...props
}: {
  children: React.ReactNode;
} & Record<string, any>) {
  // This component is processed by AccordionItem
  // It doesn't render directly, just provides content
  return null;
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
