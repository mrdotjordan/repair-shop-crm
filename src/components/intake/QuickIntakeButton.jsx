import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Clock, Plus } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function QuickIntakeButton({ variant = "default", size = "default", className = "" }) {
  return (
    <Link to={createPageUrl("Intake")}>
      <Button 
        variant={variant}
        size={size}
        className={`bg-blue-600 hover:bg-blue-700 text-white ${className}`}
      >
        <Clock className="w-4 h-4 mr-2" />
        Quick Intake
      </Button>
    </Link>
  );
}

