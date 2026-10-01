// Copyright 2026 Rehneil Lor, Jordan Colinco
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";
import { createClient } from "@/utils/supabase/client";

export interface FormattedChat {
  id: string;
  name: string;
  isGroup: boolean;
  avatarUrl: string | null;
  isOnline: boolean;
  unread: number;
  messages: {
    id: string;
    text: string;
    timestamp: string;
    isSent: boolean;
  }[];
}

interface SidebarContextType {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  chats: FormattedChat[];
  setChats: Dispatch<SetStateAction<FormattedChat[]>>;
  isLoading: boolean;
  refreshChats: () => Promise<void>;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chats, setChats] = useState<FormattedChat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  // Helper function to fetch and format active user conversations
  async function fetchConversations() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setChats([]);
      setIsLoading(false);
      return;
    }

    // 1. Get conversation IDs
    const { data: memberRows, error: memberError } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", user.id);

    if (memberError || !memberRows || memberRows.length === 0) {
      setChats([]);
      setIsLoading(false);
      return;
    }

    const conversationIds = memberRows.map((m) => m.conversation_id);

    // 2. Fetch details for conversations
    const { data: conversationsData, error: convError } = await supabase
      .from("conversations")
      .select(`
      id,
      is_group,
      name,
      created_at,
      conversation_members (
        user_id,
        profiles (
          id,
          display_name,
          avatar_url
        )
      ),
      messages (
        id,
        content,
        created_at,
        sender_id
      )
    `)
      .in("id", conversationIds)
      .order("created_at", { referencedTable: "messages", ascending: false });

    if (convError || !conversationsData) {
      console.error("Error fetching conversations:", convError?.message);
      setIsLoading(false);
      return;
    }

    // 3. Transform response
    const formattedChats: FormattedChat[] = conversationsData.map((conv) => {
      let chatName = conv.name || "Group Chat";
      let avatarUrl: string | null = null;

      if (!conv.is_group) {
        const partnerMember = conv.conversation_members.find(
          (m) => m.user_id !== user.id,
        );
        const partnerProfile = partnerMember?.profiles as unknown as {
          display_name: string;
          avatar_url: string | null;
        } | null;

        if (partnerProfile) {
          chatName = partnerProfile.display_name;
          avatarUrl = partnerProfile.avatar_url;
        }
      }

      const formattedMessages = (conv.messages || []).map((msg) => ({
        id: msg.id,
        text: msg.content,
        timestamp: new Date(msg.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isSent: msg.sender_id === user.id,
      }));

      return {
        id: conv.id,
        name: chatName,
        isGroup: conv.is_group,
        avatarUrl,
        isOnline: false,
        unread: 0,
        messages: formattedMessages,
      };
    });

    setChats(formattedChats);
    setIsLoading(false);
  }

  // Initial Fetch & Realtime Updates for Sidebar
  useEffect(() => {
    let isMounted = true;

    async function initConversations() {
      // Calling fetchConversations directly without setting state sync before promises resolve
      await fetchConversations();
    }

    initConversations();

    // Subscribe to new messages across any conversation
    const channel = supabase
      .channel("sidebar_messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => {
          if (isMounted) fetchConversations();
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <SidebarContext.Provider
      value={{
        isSidebarOpen,
        setIsSidebarOpen,
        toggleSidebar,
        chats,
        setChats,
        isLoading,
        refreshChats: fetchConversations,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}