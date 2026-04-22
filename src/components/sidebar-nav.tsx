"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "../../supabase/client";
import { Button } from "./ui/button";
import { Sparkle, Tray } from "@phosphor-icons/react";
import {
  UserCircle,
  Users,
  CreditCard,
  LogOut,
  Bot,
  ChevronLeft,
  ChevronRight,
  Radio,
  ChartLine,
  DatabaseZap,
  Blocks,
  MessageCircle,
  BotMessageSquare,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import Image from "next/image";
import { motion } from "framer-motion";
import { UserStatusIndicator } from "./ui/user-status-indicator";
import { UserStatus } from "@/types/supabase";
import { useToast } from "@/hooks/use-toast";

// Define a type for your user data structure
type UserData = {
  user: {
    email?: string;
    user_metadata?: {
      full_name?: string;
    };
  } | null;
}

type NavItem = {
  href?: string;
  label: string;
  icon?: JSX.Element;
  badge?: string;
  type: 'link' | 'heading';
}

export default function SidebarNav() {
  const supabase = createClient();
  const [user, setUser] = useState<UserData | null>(null);
  const [userStatus, setUserStatus] = useState<UserStatus>("offline");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const [isHovered, setIsHovered] = useState<string | null>(null);
  const isChatbotBuilder = pathname === '/dashboard/agents/chatbot-builder';
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const { toast } = useToast();

  // Fixed agent context detection
  const pathParts = pathname.split('/');
  const isAgentContext = 
    pathname.includes('/dashboard/agents/') && 
    pathParts.length >= 4 && 
    pathParts[3] !== 'create' &&
    !pathname.endsWith('/edit');
    
  const agentId = isAgentContext ? pathParts[3] : null;

  

  // Add this check before determining the navItems

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data as UserData);
      
      // Fetch user status from users table
      if (data.user?.id) {
        const { data: userData, error } = await supabase
          .from('users')
          .select('status')
          .eq('id', data.user.id)
          .single();
        
        if (userData?.status) {
          setUserStatus(userData.status as UserStatus);
        } else if (error && error.code === 'PGRST116') {
          // User doesn't exist in users table yet, keep default status
          console.log('User not found in users table, using default status');
        }
      }
    };
    
    fetchUser();
  }, []);

  const isActive = (path: string) => {
    if (isAgentContext) {
      const pathParts = path.split('/');
      const currentParts = pathname.split('/');
      
      // For the main agent page
      if (pathParts.length === 4) {
        return pathname === path;
      }
      
      // For subpages (playground, ai, etc.)
      const section = pathParts[4];
      const currentSection = currentParts[4] || '';
      return section === currentSection;
    }
    return pathname === path;
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const updateUserStatus = async (status: UserStatus) => {
    setIsUpdatingStatus(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get organization ID from user metadata
      const organizationId = user.user_metadata?.organization_id;
      if (!organizationId) {
        throw new Error('Organization ID not found');
      }

      // Call the update-status endpoint
      const response = await fetch('/api/user/protected/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          status: status,
          organizationId: organizationId,
          changedBy: user.id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update status');
      }

      setUserStatus(status);
      toast({
        title: "Status updated",
        description: `Your status has been changed to ${status}`,
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update your status. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Helper function to get icon style based on active state
  const getIconStyle = (href: string) => {
    const linkIsActive = isActive(href);
    return `h-4 w-4 ${linkIsActive ? 
      "text-foreground" : 
      "text-muted-foreground"}`;
  };

  // Main dashboard navigation items
  const mainNavItems: NavItem[] = [
    {
      href: "/dashboard/agents",
      label: "Agents",
      icon: <BotMessageSquare className={getIconStyle("/dashboard/agents")} />,
      type: 'link'
    },
    {
      href: "/dashboard/user-management/users",
      label: "Users",
      icon: <Users className={getIconStyle("/dashboard/user-management/users")} />,
      type: 'link'
    },
  
    {
      href: "/dashboard/subscription",
      label: "Subscription",
      icon: <CreditCard className={getIconStyle("/dashboard/subscription")} />,
      type: 'link'
    },
  ];

  // Agent-specific navigation items
  const agentNavItems: NavItem[] = agentId ? [
    
    {
      href: `/dashboard/agents/${agentId}/playground`,
      label: "Playground",
      // icon: <FlaskConical className={getIconStyle(`/dashboard/agents/${agentId}/playground`)} />,
      icon: <Sparkle size={isCollapsed ? 24 : 20} color={`${isActive(`/dashboard/agents/${agentId}/playground`) ? "#000000" : "#6b7280"}`}/>,
      type: "link"
    },
   {
    label: "CONVERSATIONS",
    type: 'heading'
   },
   {
    href: `/dashboard/agents/${agentId}/activity`,
    label: "Conversations",
    icon: <MessageCircle className={getIconStyle(`/dashboard/agents/${agentId}/activity`)} />,
    type: 'link'
  },
  {
    href: `/dashboard/agents/${agentId}/analytics`,
    label: "Analytics",
    icon: <ChartLine className={getIconStyle(`/dashboard/agents/${agentId}/analytics`)} />,
    type: 'link'
  },
  {
    label: "SETTINGS",
    type: 'heading'
   },
    {
      href: `/dashboard/agents/${agentId}/ai3`,
      label: "Agent Config",
      icon: <Bot className={getIconStyle(`/dashboard/agents/${agentId}/ai3`)} />,
      type: 'link'
    },
    
    {
      href: `/dashboard/agents/${agentId}/sources`,
      label: "Knowledge Sources",
      icon: <DatabaseZap className={getIconStyle(`/dashboard/agents/${agentId}/sources`)} />,
      type: 'link'
    },
   {
    label: "CHANNELS",
    type: 'heading'
   },
    {
      href: `/dashboard/agents/${agentId}/channels`,
      label: "Channels",
      icon: <Radio className={getIconStyle(`/dashboard/agents/${agentId}/channels`)} />,
      type: 'link'
    },
    {
      href: `/dashboard/agents/${agentId}/integrations`,
      label: "Tools",
      icon: <Blocks className={getIconStyle(`/dashboard/agents/${agentId}/integrations`)} />,
      type: 'link'
    },
   
  ] : [];

  // Modify the navItems assignment to return an empty array for chatbot builder
  const navItems = isChatbotBuilder 
    ? [] 
    : isAgentContext 
      ? agentNavItems 
      : mainNavItems;

  return (
    <motion.div 
      className={cn(
        "h-screen border-r bg-background flex flex-col transition-all duration-300",
        isCollapsed ? "w-20" : "w-64"
      )}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <div className="flex items-center justify-between p-2 border-b">
        {!isCollapsed && (
           
          
          <div className="flex items-center space-x-2 w-fit" onClick={() => router.push('/')} style={{cursor: 'pointer'}}>
            <Image src="/Website/squaredLogo.webp" alt="RevSmith" unoptimized height={60} width={60}/>
            <Image src="/Website/Logo-text.png" alt="RevSmith" unoptimized height={60} width={90}/>
            
          </div>          
          
        )}
        {isCollapsed && (
         <div className="w-full flex justify-center">

          <div className="flex" style={{cursor: 'pointer'}}>
            <Image src="/Website/squaredLogo.webp" alt="RevSmith" unoptimized height={60} width={60}/>
          </div>
         </div>
        )}
        
      </div>

      {isAgentContext && !isCollapsed && (
        <div className="relative">
        
        <motion.div 
          className="pl-2 pr-5 py-4 border-b"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 transition-colors hover:bg-gray-200/70 text-muted-foreground hover:text-foreground"
            onClick={() => router.push('/dashboard/agents')}
          >
            <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            <span className="text-black">
            Dashboard

            </span>
          </Button>
         
        </motion.div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar} 
          className="h-8 w-8 p-0 rounded-full bg-white border hover:bg-gray-200 hover:text-black transition-colors absolute -right-4 top-1/2 -translate-y-1/2 z-[9999]"
          
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
        </Button>
        </div>
      )}

      {isAgentContext && isCollapsed && (
        <div className="relative">
        <motion.div 
          className="py-3 border-b flex justify-center"
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            onClick={() => router.push('/dashboard/agents')}
          >
           <ChevronLeft className="h-4 w-4 text-muted-foreground" />
          </Button>
        
        </motion.div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar} 
          className="h-8 w-8 p-0 rounded-full bg-white border hover:bg-gray-200 transition-colors absolute -right-4 top-1/2 -translate-y-1/2 z-[9999]"
          
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
        </Button>
        </div>
      )}

      <motion.div 
        className="flex-1 py-1 px-2 flex flex-col gap-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        
        {navItems.map((item, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 * (index + 1) }}
          >
            {item.type === 'heading' ?
            isCollapsed ? (
              <div className="flex items-center border-b"></div>
            ):(
              <div className="flex items-center my-2 mx-3">
                <div className="text-xs text-muted-foreground">{item.label}</div>
              </div>
            )
            : (
              <Link href={item.href || ''}>
              <Button
                variant={isActive(item.href || '') ? "secondary" : "ghost"}
                className={cn(
                  "w-full h-10 relative group transition-all duration-200 font-medium hover:bg-gray-200/70",
                  isCollapsed ? "justify-center p-0" : "justify-start gap-3 py-1",
                  isActive(item.href || '') && "font-semibold",
                  // isHovered === item.href && !isActive(item.href || '') && ""
                )}
                onMouseEnter={() => setIsHovered(item.href || '')}
                onMouseLeave={() => setIsHovered(null)}
                title={isCollapsed ? item.label : ''}
                style={{
                  backgroundColor: isActive(item.href || '') ? "rgba(229, 231, 235, 0.7)" : ""
                }}
              >
                <motion.div
                  className={cn(
                    "flex items-center w-full", 
                    isCollapsed ? "justify-center" : "gap-1"
                  )}
                  // whileHover={{ x: isCollapsed ? 0 : 2 }}
                  transition={{ duration: 0.2 }}
                >
                  <span >
                  {item.icon}
                  </span>
                  
                  {!isCollapsed && <span className="flex-1 text-left">{item.label}</span>}
                  {!isCollapsed && item.badge && (
                    <Badge 
                      variant="secondary" 
                      className="bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </motion.div>
                
              </Button>
            </Link>
            )}
            
          </motion.div>
        ))}
      </motion.div>

      <motion.div className={cn(
          "border-t mt-auto",
          isCollapsed ? "p-2" : "p-1"
        )}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}>
      <div className="flex justify-center px-1">
              <UserStatusIndicator
                status={userStatus}
                onStatusChange={updateUserStatus}
                isLoading={isUpdatingStatus}
                size="sm"
                showText={true}
                openUpwards={true}
              />
            </div>
      </motion.div>

      <motion.div 
        className={cn(
          "border-t mt-auto",
          isCollapsed ? "p-2" : "p-4"
        )}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        
        {!isCollapsed ? (
          <div className="space-y-3 px-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCircle className="h-8 w-8" />
                <div className="text-sm max-w-[130px] truncate">
                  <p className="font-medium truncate">{user?.user?.email || "Loading..."}</p>
                  <p className="text-muted-foreground text-xs truncate">
                    {user?.user?.user_metadata?.full_name || "Loading..."}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                className="justify-start gap-2 transition-colors hover:bg-destructive/5 hover:text-destructive hover:border-destructive/20"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
            
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <UserCircle className="h-8 w-8" />
              
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 p-0 transition-colors hover:bg-destructive/5 hover:text-destructive hover:border-destructive/20"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}