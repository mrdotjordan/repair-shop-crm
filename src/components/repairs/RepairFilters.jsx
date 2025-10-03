import React, { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function RepairFilters({ onFilterChange }) {
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");

  const handleFilterChange = (type, value) => {
    if (type === "status") setStatus(value);
    if (type === "priority") setPriority(value);
    onFilterChange({ 
      status: type === "status" ? value : status, 
      priority: type === "priority" ? value : priority 
    });
  };

  return (
    <div className="flex flex-wrap gap-4 mb-6">
      <Tabs value={status} onValueChange={(value) => handleFilterChange("status", value)}>
        <TabsList className="bg-slate-100">
          <TabsTrigger value="all">All Status</TabsTrigger>
          <TabsTrigger value="intake">Intake</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      <Select value={priority} onValueChange={(value) => handleFilterChange("priority", value)}>
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Priority</SelectItem>
          <SelectItem value="low">Low</SelectItem>
          <SelectItem value="normal">Normal</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="urgent">Urgent</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}