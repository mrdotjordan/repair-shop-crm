

import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/api/entities";
import { LayoutDashboard, Wrench, Users, Package, Briefcase, Receipt, Settings, UserCog, TrendingUp, LogOut, Clock } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

export default function Layout({ children }) {
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const user = await User.me();
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    window.location.reload();
  };

  const navigationItems = [
    { title: "Dashboard", url: createPageUrl("Dashboard"), icon: LayoutDashboard, roles: ['admin', 'user'], pageId: "Dashboard" },
    { title: "Intake", url: createPageUrl("Intake"), icon: Clock, roles: ['admin', 'user'], pageId: "Intake" },
    { title: "My Work", url: createPageUrl("MyWork"), icon: Briefcase, roles: ['admin', 'user'], pageId: "MyWork" },
    { title: "Repairs", url: createPageUrl("Repairs"), icon: Wrench, roles: ['admin'], pageId: "Repairs" },
    { title: "Customers", url: createPageUrl("Customers"), icon: Users, roles: ['admin'], pageId: "Customers" },
    { title: "Inventory", url: createPageUrl("Inventory"), icon: Package, roles: ['admin'], pageId: "Inventory" },
    { title: "Purchase Orders", url: createPageUrl("PurchaseOrders"), icon: Package, roles: ['admin'], pageId: "PurchaseOrders" },
    { title: "Shop Assets", url: createPageUrl("Assets"), icon: Package, roles: ['admin'], pageId: "Assets" },
    { title: "Invoices", url: createPageUrl("Invoices"), icon: Receipt, roles: ['admin'], pageId: "Invoices" },
    { title: "Reassignments", url: createPageUrl("ReassignmentRequests"), icon: UserCog, roles: ['admin'], pageId: "ReassignmentRequests" },
    { title: "Reports", url: createPageUrl("Reports"), icon: TrendingUp, roles: ['admin'], pageId: "Reports" },
    { title: "Users", url: createPageUrl("Users"), icon: UserCog, roles: ['admin'], pageId: "Users" },
    { title: "Settings", url: createPageUrl("Settings"), icon: Settings, roles: ['admin'], pageId: "Settings" },
  ];

  const visibleItems = navigationItems.filter(item => {
    if (!currentUser) return false;
    
    // Admin sees everything they have role access to
    // The previous implementation used `item.roles.includes(currentUser.role)`
    // This new logic for 'admin' role means if the item itself is designated for admin role
    if (currentUser.role === 'admin' && item.roles.includes('admin')) return true;
    
    // Non-admin users check permissions based on pageId
    if (currentUser.role === 'user') {
      // Provide default permissions if currentUser.permissions is null or undefined
      const userPermissions = currentUser.permissions || ["Dashboard", "Intake", "MyWork"]; 
      return userPermissions.includes(item.pageId);
    }
    
    return false; // For any other role or unhandled cases
  });

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-slate-50">
        <Sidebar className="border-r border-slate-200 bg-white">
          <SidebarHeader className="border-b border-slate-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                <Wrench className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-lg">TechRepair</h2>
                <p className="text-xs text-slate-500">Management System</p>
              </div>
            </div>
            {currentUser && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500">Logged in as</p>
                <p className="font-medium text-slate-900">{currentUser.full_name}</p>
                <p className="text-xs text-slate-500 capitalize">{currentUser.role}</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleLogout}
                  className="w-full mt-3 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            )}
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`rounded-lg mb-1 transition-all duration-200 ${
                          location.pathname === item.url 
                            ? 'bg-blue-50 text-blue-700 font-medium' 
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg" />
              <h1 className="text-xl font-bold text-slate-900">TechRepair</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

