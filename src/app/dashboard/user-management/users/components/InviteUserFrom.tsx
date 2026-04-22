// src/components/invite-user-form.tsx
"use client";

import { useState } from "react";
import { inviteUserAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserPlus } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export function InviteUserForm({orgUsers, onInviteSuccess, disabled}: {orgUsers: any, onInviteSuccess?: () => void, disabled?: boolean}) {
  
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(formData: FormData) {
    setIsSubmitting(true);
    const email = formData.get("email") as string;
    const role = formData.get("role") as string;

    const existingUser = orgUsers.find((user: any) => user.email === email);
    if(existingUser){
      toast({
        title: "User Already Exists",
        description: "A user with this email address is already part of your organization.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }
    
    try {
      if (!email || !role) {
        toast({
          title: "Missing Information",
          description: "Email and role are required fields.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
      
      const result = await inviteUserAction(formData);
      console.log(result);
      
      if (result.success) {
        toast({
          title: "Invitation Sent",
          description: result.message || "User invitation has been sent successfully.",
          variant: "success",
        });
        setOpen(false);
        if (onInviteSuccess) {
          onInviteSuccess();
        }
      } else {
        toast({
          title: "Invitation Failed",
          description: result.message || "Failed to send the invitation. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred while sending the invitation.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <UserPlus className="h-4 w-4 mr-2" /> Invite User
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite New User</DialogTitle>
          <DialogDescription>
            Send an invitation to join your organization.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 py-4" onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(new FormData(e.currentTarget));
        }}>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="user@example.com"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select name="role" required>
              <SelectTrigger id="role">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                {/* <SelectItem value="admin">Admin</SelectItem> */}
                <SelectItem value="owner">Admin</SelectItem>
                <SelectItem value="agent">Agent</SelectItem>
                {/* <SelectItem value="light_agent">Light Agent</SelectItem> */}
              </SelectContent>
            </Select>
          </div>
          
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send Invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}