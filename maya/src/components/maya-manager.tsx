"use client";

import React, { useState, useEffect } from "react";
import { saveCustomVrmToDB, getAllSavedVrms, setActiveVrmId, deleteVrmFromDB, getActiveVrmId, VrmMetadata } from "@/lib/vrm-storage";
import { supabase, useSupabase } from "./supabase-provider";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Trash2, CheckCircle, Upload, Star, Sparkles, Link as LinkIcon, Palette } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PricingModal } from "./pricing-modal";

import type { MayaUserTier } from "@/lib/types";

export default function MayaManager({ userTier = 'free' }: { userTier?: MayaUserTier }) {
  const [avatars, setAvatars] = useState<VrmMetadata[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useSupabase();

  useEffect(() => {
    loadAvatars();
    setActiveId(getActiveVrmId());
  }, []);

  const loadAvatars = async () => {
    const list = await getAllSavedVrms();
    setAvatars(list);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".vrm") && !lowerName.endsWith(".glb")) {
      toast({
        title: "Invalid file type",
        description: "Please select a .vrm or .glb 3D avatar file",
        variant: "destructive"
      });
      return;
    }


    setIsUploading(true);
    try {
      const meta = await saveCustomVrmToDB(file, file.name, userTier as any);
      if ((userTier === 'pro' || userTier === 'ultra') && user?.id && user.id !== 'local-demo-user') {
        try {
          await supabase.storage
            .from('avatars')
            .upload(`${user.id}/${meta.id}-${file.name}`, file, { upsert: true });
        } catch {
          // Local IndexedDB copy remains immediately usable even if cloud bucket is unavailable
        }
      }

      await loadAvatars();
      handleSetActive(meta.id);
      toast({
        title: "Avatar uploaded",
        description: "Your custom VRM avatar is ready to use!"
      });
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err.message || "Could not save avatar to local storage.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSetActive = (id: string | null) => {
    setActiveVrmId(id);
    setActiveId(id);
    window.dispatchEvent(new Event('avatar-changed'));
  };

  const handleDelete = async (id: string) => {
    await deleteVrmFromDB(id);
    if (activeId === id) {
      handleSetActive(null);
    }
    await loadAvatars();
  };
  
  const handleIntegrationClick = (name: string, requiredTier: string) => {
    if (requiredTier === 'pro' && userTier === 'free') {
      setIsPricingOpen(true);
      return;
    }
    if (requiredTier === 'ultra' && userTier !== 'ultra') {
      setIsPricingOpen(true);
      return;
    }
    toast({
      title: `${name} Integration`,
      description: "This integration requires a developer API key to be configured in the dashboard.",
    });
  };

  return (
    <div className="space-y-6">
      <PricingModal isOpen={isPricingOpen} onClose={() => setIsPricingOpen(false)} currentTier={userTier as any} />
      <Card>
        <CardHeader>
          <CardTitle>Create & Import Avatars</CardTitle>
          <CardDescription>Bring your own characters into the app.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Free Tier: Web Builder */}
            <div className="relative border rounded-lg p-4 flex flex-col items-center justify-center text-center space-y-3 bg-muted/30">
              <div className="p-3 bg-primary/10 text-primary rounded-full">
                <Palette className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">Enterprise Avatar Builder</h4>
                <p className="text-xs text-muted-foreground mt-1">Connect MetaPerson, Avaturn, or custom executive builders.</p>
              </div>
              <Button size="sm" variant="outline" className="w-full mt-2" onClick={() => handleIntegrationClick("Streamoji Builder", "free")}>
                Open Builder
              </Button>
            </div>

            {/* Pro Tier: VRoid Hub */}
            <div className="relative border rounded-lg p-4 flex flex-col items-center justify-center text-center space-y-3 bg-muted/30 overflow-hidden">
              {userTier === 'free' && (
                <div className="absolute inset-0 bg-background/80 z-10 flex flex-col items-center justify-center backdrop-blur-[2px]">
                  <Star className="w-5 h-5 text-amber-400 mb-1" />
                  <p className="text-xs font-medium text-amber-500">Pro Feature</p>
                </div>
              )}
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-full">
                <LinkIcon className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">VRoid Hub Sync</h4>
                <p className="text-xs text-muted-foreground mt-1">Connect your account and import your VRoid library.</p>
              </div>
              <Button size="sm" variant="outline" className="w-full mt-2" onClick={() => handleIntegrationClick("VRoid Hub", "pro")}>
                Connect VRoid
              </Button>
            </div>

            {/* Ultra Tier: AI Text-to-3D */}
            <div className="relative border rounded-lg p-4 flex flex-col items-center justify-center text-center space-y-3 bg-muted/30 overflow-hidden">
              {(userTier === 'free' || userTier === 'pro') && (
                <div className="absolute inset-0 bg-background/80 z-10 flex flex-col items-center justify-center backdrop-blur-[2px]">
                  <Sparkles className="w-5 h-5 text-purple-400 mb-1" />
                  <p className="text-xs font-medium text-purple-500">Ultra Feature</p>
                </div>
              )}
              <div className="p-3 bg-purple-500/10 text-purple-500 rounded-full">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">AI 3D Generator</h4>
                <p className="text-xs text-muted-foreground mt-1">Generate a rigged 3D avatar from a text prompt.</p>
              </div>
              <Button size="sm" variant="outline" className="w-full mt-2" onClick={() => handleIntegrationClick("Text-to-3D AI", "ultra")}>
                Generate Avatar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manage Custom Avatars &amp; Enterprise Digital Twins</CardTitle>
          <CardDescription>Upload MetaPerson, Avaturn, Rocketbox, or custom studio .glb / .vrm characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="relative">
              <label className="flex items-center justify-center w-full p-4 border-2 border-dashed rounded-lg transition-colors cursor-pointer hover:bg-muted/50">
                <div className="flex flex-col items-center space-y-2">
                  <Upload className="w-6 h-6" />
                  <span className="text-sm font-medium">Upload Enterprise Digital Twin (.glb or .vrm)</span>
                </div>
                <input 
                  type="file" 
                  accept=".vrm,.glb" 
                  className="hidden" 
                  onChange={handleFileUpload}
                  disabled={isUploading}
                />
              </label>
              {isUploading && <p className="text-sm text-center mt-2 text-muted-foreground">Uploading...</p>}
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold mt-6 mb-2">Saved Avatars (Local Storage)</h4>
              <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                <span className="text-sm font-medium truncate">Default (companion.vrm)</span>
                <Button 
                  variant={activeId === null ? "default" : "secondary"} 
                  size="sm"
                  onClick={() => handleSetActive(null)}
                >
                  {activeId === null ? <CheckCircle className="w-4 h-4 mr-1" /> : null}
                  {activeId === null ? "Active" : "Use"}
                </Button>
              </div>
              
              {avatars.map(avatar => (
                <div key={avatar.id} className="flex items-center justify-between p-3 border rounded-md">
                  <span className="text-sm font-medium truncate max-w-[200px]" title={avatar.name}>
                    {avatar.name}
                  </span>
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant={activeId === avatar.id ? "default" : "secondary"} 
                      size="sm"
                      onClick={() => handleSetActive(avatar.id)}
                    >
                      {activeId === avatar.id ? <CheckCircle className="w-4 h-4 mr-1" /> : null}
                      {activeId === avatar.id ? "Active" : "Use"}
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="icon"
                      onClick={() => handleDelete(avatar.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {avatars.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No custom avatars uploaded.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
