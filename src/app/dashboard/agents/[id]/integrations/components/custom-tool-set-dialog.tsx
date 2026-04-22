import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { SubscriptionCheck } from "@/utils/subscription-check";
import { useUser } from "@/app/context/UserContext";

// Phone number format presets based on international standards
const phoneFormatPresets = [
  {
    id: "e164",
    name: "E.164 (ITU)",
    description: "+92321321321 - International standard for global communication",
    sample: "+92321321321",
    formattingRules: {
      includePlusPrefix: true,
      includeCountryCode: true,
      groupingStrategy: "none",
      separator: ""
    }
  },
  {
    id: "itu_e123",
    name: "ITU E.123",
    description: "+92 321 321 321 - International notation with spacing",
    sample: "+92 321 321 321",
    formattingRules: {
      includePlusPrefix: true,
      includeCountryCode: true,
      groupingStrategy: "international_groups",
      separator: " ",
      defaultGroupSize: 3
    }
  },
  {
    id: "hyphenated",
    name: "Hyphenated",
    description: "+92-321-321-321 - International notation with hyphens",
    sample: "+92-321-321-321",
    formattingRules: {
      includePlusPrefix: true,
      includeCountryCode: true,
      groupingStrategy: "international_groups",
      separator: "-",
      defaultGroupSize: 3
    }
  },
  {
    id: "national_digits",
    name: "National Digits",
    description: "0321321321 - Local format without country code",
    sample: "0321321321",
    formattingRules: {
      includePlusPrefix: false,
      includeCountryCode: false,
      groupingStrategy: "none",
      separator: ""
    }
  },
  {
    id: "compact",
    name: "Compact",
    description: "92321321321 - Raw digits with country code",
    sample: "92321321321",
    formattingRules: {
      includePlusPrefix: false,
      includeCountryCode: true,
      groupingStrategy: "none",
      separator: ""
    }
  }
];

// Helper function to validate phone format preset
const validatePhoneFormatPreset = (presetId: string | undefined): "e164" | "itu_e123" | "hyphenated" | "national_digits" | "compact" => {
  const validPresets = ["e164", "itu_e123", "hyphenated", "national_digits", "compact"];
  return validPresets.includes(presetId || "") ? (presetId as any) : "e164";
};

const customToolSetSchema = z.object({
  // generalPrompt: z.string().min(1, "General prompt is required"),
  description: z.string().min(1, "Description is required"),
  phoneFormatPreset: z.enum(["e164", "itu_e123", "hyphenated", "national_digits", "compact"], {
    required_error: "Please select a phone number format",
  }),
});

type CustomToolSetFormData = z.infer<typeof customToolSetSchema>;

interface CustomToolSetDialogProps {
  agentId: string;
  onSuccess: () => void;
  mode?: 'create' | 'edit';
  existingData?: {
    id: string;
    description: string;
    metadata?: {
      phoneNumberFormat?: {
        presetId: string;
        presetName: string;
        format: string;
        sample: string;
        formattingRules: any;
      };
    };
  };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CustomToolSetDialog({ agentId, onSuccess, mode = 'create', existingData, open, onOpenChange }: CustomToolSetDialogProps) {
  const { toast } = useToast();
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [organizationName, setOrganizationName] = useState<string>("");
  const {supabase, loading: contextLoading} = useUser()

  // Use external open state if provided, otherwise use internal state
  const isOpen = open !== undefined ? open : internalOpen;
  const setIsOpen = onOpenChange || setInternalOpen;

  const form = useForm<CustomToolSetFormData>({
    resolver: zodResolver(customToolSetSchema),
    defaultValues: {
      // generalPrompt: "",
      description: existingData?.description || "",
      phoneFormatPreset: validatePhoneFormatPreset(existingData?.metadata?.phoneNumberFormat?.presetId),
    }
  });

  // Watch form values
  const watchedValues = form.watch();

  const onSubmit = async (data: CustomToolSetFormData) => {
    try {
      setIsLoading(true);
      
      // Wait for context to be ready
      if (contextLoading || !supabase) {
        toast({
          title: "Loading",
          description: "Please wait while the system initializes.",
          variant: "default",
        });
        return;
      }

      // Get the current user and their organization
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("User not authenticated");
      }

      // Get user's organization
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (userError || !userData) {
        throw new Error("Failed to fetch user organization");
      }

      // Get organization name
      const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .select('name')
        .eq('id', userData.organization_id)
        .single();

      if (orgError || !orgData) {
        throw new Error("Failed to fetch organization details");
      }

      setOrganizationName(orgData.name);

      // Create phone number format configuration
      const selectedPreset = phoneFormatPresets.find(p => p.id === data.phoneFormatPreset);

      const phoneNumberConfig = {
        presetId: data.phoneFormatPreset,
        presetName: selectedPreset?.name || "E.164 (ITU)",
        format: selectedPreset?.description || "+92321321321 - International standard for global communication",
        sample: selectedPreset?.sample || "+92321321321",
        formattingRules: selectedPreset?.formattingRules || {
          includePlusPrefix: true,
          includeCountryCode: true,
          groupingStrategy: "none",
          separator: ""
        }
      };

      if (mode === 'edit' && existingData) {
        // Update existing tool set
        const { error: updateError } = await supabase
          .from('integration')
          .update({
            description: data.description,
            metadata: {
              phoneNumberFormat: phoneNumberConfig
            }
          })
          .eq('id', existingData.id);

        if (updateError) {
          throw new Error("Failed to update custom tool set");
        }

        toast({
          title: "Success",
          description: "Custom tool set has been updated successfully.",
        });
      } else {
        // Create new tool set
        // Check if the agent already has a custom tool set
        const { data: existingIntegration, error: checkError } = await supabase
          .from('integration')
          .select('id')
          .eq('agent_id', agentId)
          .eq('type', 'custom')
          .single();

        if (checkError && checkError.code !== 'PGRST116') { 
          throw new Error("Failed to check existing integration");
        }

        if (!existingIntegration) {
          const { error: insertError } = await supabase
            .from('integration')
            .insert({
              agent_id: agentId,
              apps: orgData.name,
              description: data.description,
              metadata: {
                phoneNumberFormat: phoneNumberConfig
              },
              type: 'custom',
              organization_id: userData.organization_id,
              user_id: user.id
            });

          if (insertError) {
            throw new Error("Failed to create custom tool set");
          }

          toast({
            title: "Success",
            description: "Custom tool set has been created successfully.",
          });
        }
      }

      setIsOpen(false);
      onSuccess();
      form.reset();
    } catch (error) {
      console.error("Error creating/updating custom tool set:", error);
      toast({
        title: "Error",
        description: `Failed to ${mode === 'edit' ? 'update' : 'create'} custom tool set. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SubscriptionCheck requiredFeature={{ name: "actions" }}>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        {mode === 'create' && (
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 bg-black text-white hover:bg-gray-800">
              <Plus className="h-4 w-4" />
              Add Custom Tool
            </Button>
          </DialogTrigger>
        )}
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{mode === 'edit' ? 'Edit Tool Set Guidelines' : 'General Guidelines For Tool Set'}</DialogTitle>
            <DialogDescription>
            <ol className="list-decimal list-inside">
                <li>
                Enter the tools you have added and if you would like to collect information regarding the tools before execution.
                </li>
                <li>
                Give general guidelines regarding the tools you've added write it below.
                </li>
                <li>
                Configure phone number formatting preferences for your custom tools.
                </li>
                <li>
                Make your instructions clear and concise.
                </li>
                </ol>
            </DialogDescription>
          </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 px-1">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter a description for your custom tool set"
                      className="min-h-[250px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Phone Number Format</h3>
              <p className="text-sm text-gray-600">Choose from internationally recognized phone number formats</p>

              <FormField
                control={form.control}
                name="phoneFormatPreset"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormControl>
                      <div className="grid grid-cols-1 gap-3">
                        {phoneFormatPresets.map((preset) => (
                          <div
                            key={preset.id}
                            className={`relative flex cursor-pointer rounded-lg border bg-white p-4 shadow-sm focus:outline-none ${
                              field.value === preset.id
                                ? "border-blue-500 ring-2 ring-blue-500"
                                : "border-gray-300"
                            }`}
                            onClick={() => field.onChange(preset.id)}
                          >
                            <div className="flex items-center">
                              <input
                                type="radio"
                                name={field.name}
                                value={preset.id}
                                checked={field.value === preset.id}
                                onChange={() => field.onChange(preset.id)}
                                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                            </div>
                            <div className="ml-3 flex-1">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    {preset.name}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {preset.description}
                                  </p>
                                </div>
                                <div className="ml-4">
                                  <code className="inline-flex items-center rounded-md bg-gray-100 px-2.5 py-0.5 text-sm font-mono text-gray-800">
                                    {preset.sample}
                                  </code>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>


            <div className="flex justify-end gap-4 pt-4 border-t mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-black text-white hover:bg-gray-800"
                  disabled={isLoading || contextLoading}
                >
                  {contextLoading 
                    ? "Loading..." 
                    : isLoading 
                      ? (mode === 'edit' ? "Updating..." : "Creating...") 
                      : (mode === 'edit' ? "Update Tool Set" : "Create Tool Set")
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </SubscriptionCheck>
  );
} 



