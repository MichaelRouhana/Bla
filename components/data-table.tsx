"use client"

import * as React from "react"
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconCircleCheckFilled,
  IconDotsVertical,
  IconGripVertical,
  IconLayoutColumns,
  IconLoader,
  IconPlus,
  IconTrendingUp,
} from "@tabler/icons-react"
import {
  ColumnDef,
  ColumnFiltersState,
  Row,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { toast } from "@/components/ui/sonner"
import { z } from "zod"
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Drawer,
  FormControl,
  FormLabel,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  TextField,
  Typography,
} from "@mui/material"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

import { useIsMobile } from "@/hooks/use-mobile"

export const schema = z.object({
  id: z.number(),
  header: z.string(),
  type: z.string(),
  status: z.string(),
  target: z.string(),
  limit: z.string(),
  reviewer: z.string(),
})

// Tab Panel component for MUI
interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  )
}

// Create a separate component for the drag handle
function DragHandle({ id }: { id: number }) {
  const { attributes, listeners } = useSortable({
    id,
  })

  return (
    <IconButton
      {...attributes}
      {...listeners}
      size="small"
      sx={{ color: 'text.secondary' }}
    >
      <IconGripVertical />
    </IconButton>
  )
}

const columns: ColumnDef<z.infer<typeof schema>>[] = [
  {
    id: "drag",
    header: () => null,
    cell: ({ row }) => <DragHandle id={row.original.id} />,
  },
  {
    id: "select",
    header: ({ table }) => (
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
          onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
          inputProps={{ 'aria-label': 'Select all' }}
        />
      </Box>
    ),
    cell: ({ row }) => (
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Checkbox
          checked={row.getIsSelected()}
          onChange={(e) => row.toggleSelected(e.target.checked)}
          inputProps={{ 'aria-label': 'Select row' }}
        />
      </Box>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "header",
    header: "Header",
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />
    },
    enableHiding: false,
  },
  {
    accessorKey: "type",
    header: "Section Type",
    cell: ({ row }) => (
      <Box sx={{ width: 128 }}>
        <Chip label={row.original.type} variant="outlined" size="small" />
      </Box>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Chip
        icon={row.original.status === "Done" ? 
          <IconCircleCheckFilled style={{ color: '#10b981' }} /> : 
          <IconLoader />
        }
        label={row.original.status}
        variant="outlined"
        size="small"
      />
    ),
  },
  {
    accessorKey: "target",
    header: () => <Box sx={{ textAlign: 'right', width: '100%' }}>Target</Box>,
    cell: ({ row }) => (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          toast.promise(new Promise((resolve) => setTimeout(resolve, 1000)), {
            loading: `Saving ${row.original.header}`,
            success: "Done",
            error: "Error",
          })
        }}
      >
        <TextField
          size="small"
          variant="outlined"
          defaultValue={row.original.target}
          sx={{ 
            width: 64,
            '& .MuiInputBase-input': { 
              textAlign: 'right',
              padding: '4px 8px'
            }
          }}
        />
      </form>
    ),
  },
  {
    accessorKey: "limit",
    header: () => <Box sx={{ textAlign: 'right', width: '100%' }}>Limit</Box>,
    cell: ({ row }) => (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          toast.promise(new Promise((resolve) => setTimeout(resolve, 1000)), {
            loading: `Saving ${row.original.header}`,
            success: "Done",
            error: "Error",
          })
        }}
      >
        <TextField
          size="small"
          variant="outlined"
          defaultValue={row.original.limit}
          sx={{ 
            width: 64,
            '& .MuiInputBase-input': { 
              textAlign: 'right',
              padding: '4px 8px'
            }
          }}
        />
      </form>
    ),
  },
  {
    accessorKey: "reviewer",
    header: "Reviewer",
    cell: ({ row }) => {
      const isAssigned = row.original.reviewer !== "Assign reviewer"

      if (isAssigned) {
        return <Typography variant="body2">{row.original.reviewer}</Typography>
      }

      return (
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <Select
            value=""
            displayEmpty
            renderValue={() => "Assign reviewer"}
          >
            <MenuItem value="Eddie Lake">Eddie Lake</MenuItem>
            <MenuItem value="Jamik Tashpulatov">Jamik Tashpulatov</MenuItem>
          </Select>
        </FormControl>
      )
    },
  },
  {
    id: "actions",
    cell: () => {
      const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null)
      const open = Boolean(anchorEl)
      
      const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget)
      }
      
      const handleClose = () => {
        setAnchorEl(null)
      }

      return (
        <>
          <IconButton 
            aria-label="Open menu"
            onClick={handleClick}
            size="small"
          >
            <IconDotsVertical />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
          >
            <MenuItem onClick={handleClose}>Edit</MenuItem>
            <MenuItem onClick={handleClose}>Make a copy</MenuItem>
            <MenuItem onClick={handleClose}>Favorite</MenuItem>
            <Divider />
            <MenuItem onClick={handleClose} sx={{ color: 'error.main' }}>
              Delete
            </MenuItem>
          </Menu>
        </>
      )
    },
  },
]

function DraggableRow({ row }: { row: Row<z.infer<typeof schema>> }) {
  const { transform, transition, setNodeRef, isDragging } = useSortable({
    id: row.original.id,
  })

  return (
    <TableRow
      ref={setNodeRef}
      selected={row.getIsSelected()}
      sx={{
        transform: CSS.Transform.toString(transform),
        transition: transition,
        opacity: isDragging ? 0.8 : 1,
        zIndex: isDragging ? 10 : 0,
        position: 'relative',
      }}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  )
}

export function DataTable({
  data: initialData,
}: {
  data: z.infer<typeof schema>[]
}) {
  const [data, setData] = React.useState(() => initialData)
  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })
  const [tabValue, setTabValue] = React.useState(0)
  const [columnMenuAnchor, setColumnMenuAnchor] = React.useState<null | HTMLElement>(null)
  
  const sortableId = React.useId()
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )

  const dataIds = React.useMemo<UniqueIdentifier[]>(
    () => data?.map(({ id }) => id) || [],
    [data]
  )

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row.id.toString(),
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (active && over && active.id !== over.id) {
      setData((data) => {
        const oldIndex = dataIds.indexOf(active.id)
        const newIndex = dataIds.indexOf(over.id)
        return arrayMove(data, oldIndex, newIndex)
      })
    }
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: { xs: 2, lg: 3 }, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 120, display: { xs: 'flex', xl: 'none' } }}>
          <Select value="outline" displayEmpty>
            <MenuItem value="outline">Outline</MenuItem>
            <MenuItem value="past-performance">Past Performance</MenuItem>
            <MenuItem value="key-personnel">Key Personnel</MenuItem>
            <MenuItem value="focus-documents">Focus Documents</MenuItem>
          </Select>
        </FormControl>
        
        <Tabs 
          value={tabValue} 
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{ display: { xs: 'none', xl: 'flex' } }}
        >
          <Tab label="Outline" />
          <Tab label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>Past Performance</span>
              <Chip label="3" size="small" />
            </Stack>
          } />
          <Tab label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>Key Personnel</span>
              <Chip label="2" size="small" />
            </Stack>
          } />
          <Tab label="Focus Documents" />
        </Tabs>
        
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<IconLayoutColumns />}
            endIcon={<IconChevronDown />}
            onClick={(e) => setColumnMenuAnchor(e.currentTarget)}
          >
            <Typography variant="body2" sx={{ display: { xs: 'none', lg: 'inline' } }}>
              Customize Columns
            </Typography>
            <Typography variant="body2" sx={{ display: { xs: 'inline', lg: 'none' } }}>
              Columns
            </Typography>
          </Button>
          
          <Menu
            anchorEl={columnMenuAnchor}
            open={Boolean(columnMenuAnchor)}
            onClose={() => setColumnMenuAnchor(null)}
          >
            {table
              .getAllColumns()
              .filter((column) => typeof column.accessorFn !== "undefined" && column.getCanHide())
              .map((column) => (
                <MenuItem key={column.id}>
                  <Checkbox
                    checked={column.getIsVisible()}
                    onChange={(e) => column.toggleVisibility(e.target.checked)}
                  />
                  <Typography sx={{ textTransform: 'capitalize', ml: 1 }}>
                    {column.id}
                  </Typography>
                </MenuItem>
              ))}
          </Menu>
          
          <Button
            variant="outlined"
            size="small"
            startIcon={<IconPlus />}
          >
            <Typography variant="body2" sx={{ display: { xs: 'none', lg: 'inline' } }}>
              Add Section
            </Typography>
          </Button>
        </Stack>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Paper sx={{ overflow: 'hidden' }}>
          <DndContext
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
            sensors={sensors}
            id={sortableId}
          >
            <TableContainer>
              <Table>
                <TableHead sx={{ backgroundColor: 'grey.100', position: 'sticky', top: 0, zIndex: 10 }}>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableCell key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableHead>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    <SortableContext
                      items={dataIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {table.getRowModel().rows.map((row) => (
                        <DraggableRow key={row.id} row={row} />
                      ))}
                    </SortableContext>
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} sx={{ textAlign: 'center', py: 3 }}>
                        <Typography color="text.secondary">No results.</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </DndContext>
        </Paper>
        
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, mt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', lg: 'flex' } }}>
            {table.getFilteredSelectedRowModel().rows.length} of{" "}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </Typography>
          
          <Stack direction="row" spacing={2} alignItems="center" sx={{ width: { xs: '100%', lg: 'auto' } }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ display: { xs: 'none', lg: 'flex' } }}>
              <Typography variant="body2">Rows per page</Typography>
              <FormControl size="small">
                <Select
                  value={table.getState().pagination.pageSize}
                  onChange={(e) => table.setPageSize(Number(e.target.value))}
                  sx={{ minWidth: 80 }}
                >
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <MenuItem key={pageSize} value={pageSize}>
                      {pageSize}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            
            <Typography variant="body2">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </Typography>
            
            <Stack direction="row" spacing={1}>
              <IconButton
                size="small"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
                sx={{ display: { xs: 'none', lg: 'flex' } }}
              >
                <IconChevronsLeft />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronLeft />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronRight />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
                sx={{ display: { xs: 'none', lg: 'flex' } }}
              >
                <IconChevronsRight />
              </IconButton>
            </Stack>
          </Stack>
        </Stack>
      </TabPanel>
      
      <TabPanel value={tabValue} index={1}>
        <Box sx={{ aspectRatio: '16/9', width: '100%', border: '2px dashed', borderColor: 'divider', borderRadius: 1 }} />
      </TabPanel>
      
      <TabPanel value={tabValue} index={2}>
        <Box sx={{ aspectRatio: '16/9', width: '100%', border: '2px dashed', borderColor: 'divider', borderRadius: 1 }} />
      </TabPanel>
      
      <TabPanel value={tabValue} index={3}>
        <Box sx={{ aspectRatio: '16/9', width: '100%', border: '2px dashed', borderColor: 'divider', borderRadius: 1 }} />
      </TabPanel>
    </Box>
  )
}

const chartData = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 },
]

const chartConfig = {
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} satisfies ChartConfig

function TableCellViewer({ item }: { item: z.infer<typeof schema> }) {
  const isMobile = useIsMobile()
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  return (
    <>
      <Button
        variant="text"
        sx={{ color: 'text.primary', textAlign: 'left', p: 0, justifyContent: 'flex-start' }}
        onClick={() => setDrawerOpen(true)}
      >
        {item.header}
      </Button>
      
      <Drawer
        anchor={isMobile ? "bottom" : "right"}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: { 
            width: isMobile ? '100%' : 400,
            maxWidth: '100vw'
          }
        }}
      >
        <Box sx={{ p: 3 }}>
          <Stack spacing={1} sx={{ mb: 3 }}>
            <Typography variant="h6">{item.header}</Typography>
            <Typography variant="body2" color="text.secondary">
              Showing total visitors for the last 6 months
            </Typography>
          </Stack>
          
          <Stack spacing={3}>
            {!isMobile && (
              <>
                <ChartContainer config={chartConfig}>
                  <AreaChart
                    accessibilityLayer
                    data={chartData}
                    margin={{ left: 0, right: 10 }}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      tickFormatter={(value) => value.slice(0, 3)}
                      hide
                    />
                    <ChartTooltip
                      cursor={false}
                      content={<ChartTooltipContent indicator="dot" />}
                    />
                    <Area
                      dataKey="mobile"
                      type="natural"
                      fill="var(--color-mobile)"
                      fillOpacity={0.6}
                      stroke="var(--color-mobile)"
                      stackId="a"
                    />
                    <Area
                      dataKey="desktop"
                      type="natural"
                      fill="var(--color-desktop)"
                      fillOpacity={0.4}
                      stroke="var(--color-desktop)"
                      stackId="a"
                    />
                  </AreaChart>
                </ChartContainer>
                
                <Divider />
                
                <Stack spacing={1}>
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Typography variant="body2" fontWeight="medium">
                      Trending up by 5.2% this month
                    </Typography>
                    <IconTrendingUp size={16} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    Showing total visitors for the last 6 months. This is just
                    some random text to test the layout. It spans multiple lines
                    and should wrap around.
                  </Typography>
                </Stack>
                
                <Divider />
              </>
            )}
            
            <Box component="form" sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Stack spacing={1}>
                <FormLabel>Header</FormLabel>
                <TextField defaultValue={item.header} fullWidth />
              </Stack>
              
              <Stack direction="row" spacing={2}>
                <Stack spacing={1} flex={1}>
                  <FormLabel>Type</FormLabel>
                  <FormControl fullWidth>
                    <Select value={item.type}>
                      <MenuItem value="Table of Contents">Table of Contents</MenuItem>
                      <MenuItem value="Executive Summary">Executive Summary</MenuItem>
                      <MenuItem value="Technical Approach">Technical Approach</MenuItem>
                      <MenuItem value="Design">Design</MenuItem>
                      <MenuItem value="Capabilities">Capabilities</MenuItem>
                      <MenuItem value="Focus Documents">Focus Documents</MenuItem>
                      <MenuItem value="Narrative">Narrative</MenuItem>
                      <MenuItem value="Cover Page">Cover Page</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>
                
                <Stack spacing={1} flex={1}>
                  <FormLabel>Status</FormLabel>
                  <FormControl fullWidth>
                    <Select value={item.status}>
                      <MenuItem value="Done">Done</MenuItem>
                      <MenuItem value="In Progress">In Progress</MenuItem>
                      <MenuItem value="Not Started">Not Started</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>
              </Stack>
              
              <Stack direction="row" spacing={2}>
                <Stack spacing={1} flex={1}>
                  <FormLabel>Target</FormLabel>
                  <TextField defaultValue={item.target} fullWidth />
                </Stack>
                
                <Stack spacing={1} flex={1}>
                  <FormLabel>Limit</FormLabel>
                  <TextField defaultValue={item.limit} fullWidth />
                </Stack>
              </Stack>
              
              <Stack spacing={1}>
                <FormLabel>Reviewer</FormLabel>
                <FormControl fullWidth>
                  <Select value={item.reviewer}>
                    <MenuItem value="Eddie Lake">Eddie Lake</MenuItem>
                    <MenuItem value="Jamik Tashpulatov">Jamik Tashpulatov</MenuItem>
                    <MenuItem value="Emily Whalen">Emily Whalen</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Box>
            
            <Stack direction="row" spacing={1} sx={{ pt: 2 }}>
              <Button variant="contained">Submit</Button>
              <Button variant="outlined" onClick={() => setDrawerOpen(false)}>
                Done
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Drawer>
    </>
  )
}
