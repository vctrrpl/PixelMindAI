import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Crown, Zap } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { PricingTable } from '@clerk/nextjs';
import { Button } from './ui/button';

const UpgradeModal = ({ isOpen, onClose, restrictedTool, reason }) => {
  const getToolNames = (toolId) => {
    const toolNames = {
      background: 'AI Background Tools',
      ai_extender: 'AI Image Extender',
      ai_edit: 'AI Editor',
      ai_retouch: 'AI Retouch',
      ai_image_edit: 'AI Image Edit',
      projects: 'More than 3 Projects',
    };
    return toolNames[toolId] || 'Premium Feature';
  };
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl sm:max-w-4xl border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Crown className="w-5 h-5 text-amber-400" />
            <DialogTitle className="text-2xl font-bold text-foreground mb-2 text-balance">
              Upgrade to Pro
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {restrictedTool && (
            <Alert className="bg-amber-500/10 border-amber-500/20">
              <Zap className="h-5 w-5 text-amber-400" />
              <AlertDescription className="text-amber-300/80">
                <div className="font-bold text-amber-400 mb-1">
                  {getToolNames(restrictedTool)} - Pro Feature
                </div>
                {reason ||
                  `${getToolNames(restrictedTool)} is only available on the Pro plan. Upgrade to Pro to unlock this feature.`}
              </AlertDescription>
            </Alert>
          )}
        </div>
        <PricingTable
          checkoutProps={{
            appearance: { elements: { drawerRoot: { zIndex: 20000 } } },
          }}
        />

        <DialogFooter className="justify-center">
          <Button variant="ghost" onClick={onClose}>
            Maybe Later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UpgradeModal;
