const fs = require('fs');
const path = require('path');

const EXPORTS = [
  "Sidebar", "SidebarContent", "SidebarFooter", "SidebarGroup", "SidebarGroupAction",
  "SidebarGroupContent", "SidebarGroupLabel", "SidebarHeader", "SidebarInput", "SidebarInset",
  "SidebarMenu", "SidebarMenuAction", "SidebarMenuBadge", "SidebarMenuButton", "SidebarMenuItem",
  "SidebarMenuSkeleton", "SidebarMenuSub", "SidebarMenuSubButton", "SidebarMenuSubItem",
  "SidebarProvider", "SidebarRail", "SidebarSeparator", "SidebarTrigger", "useSidebar"
];

const IGNORED_DIRS = ['node_modules', '.git', '.next', 'dist', 'out'];
const VALID_EXTENSIONS = ['.js', '.ts', '.jsx', '.tsx'];

const results = {};

function searchDirectory(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.includes(entry.name)) {
        searchDirectory(fullPath);
      }
    } else if (VALID_EXTENSIONS.includes(path.extname(entry.name))) {
      const content = fs.readFileSync(fullPath, 'utf8');
      EXPORTS.forEach(name => {
        const regex = new RegExp(`\\b${name}\\b`, 'g');
        if (regex.test(content)) {
          if (!results[name]) results[name] = [];
          results[name].push(fullPath);
        }
      });
    }
  }
}

searchDirectory(path.resolve('./'));

console.log("📦 Sidebar usage summary:\n");
EXPORTS.forEach(name => {
  if (results[name]) {
    console.log(`🔹 ${name} → ${results[name].length} file(s):`);
    results[name].forEach(file => console.log(`   - ${file}`));
  }
});
