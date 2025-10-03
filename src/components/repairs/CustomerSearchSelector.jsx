import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export default function CustomerSearchSelector({ 
  customers, 
  selectedCustomerId, 
  onCustomerSelect, 
  onNewCustomer 
}) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  // Find the selected customer
  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  // Filter customers based on search
  const filteredCustomers = customers.filter(customer =>
    customer.full_name?.toLowerCase().includes(searchValue.toLowerCase()) ||
    customer.phone?.includes(searchValue) ||
    customer.email?.toLowerCase().includes(searchValue.toLowerCase())
  );

  const handleSelect = (customerId) => {
    onCustomerSelect(customerId);
    setOpen(false);
    setSearchValue("");
  };

  const handleNewCustomer = () => {
    onNewCustomer();
    setOpen(false);
    setSearchValue("");
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="customer_search">Customer</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {selectedCustomer ? (
              <div className="flex flex-col items-start">
                <span className="font-medium">{selectedCustomer.full_name}</span>
                {selectedCustomer.phone && (
                  <span className="text-xs text-slate-500">{selectedCustomer.phone}</span>
                )}
              </div>
            ) : (
              "Search for customer..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput 
              placeholder="Search customers by name, phone, or email..." 
              value={searchValue}
              onValueChange={setSearchValue}
            />
            <CommandList>
              <CommandEmpty>
                <div className="py-6 text-center text-sm">
                  <div className="mb-2">No customers found.</div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNewCustomer}
                    className="text-blue-600 border-blue-300 hover:bg-blue-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Customer
                  </Button>
                </div>
              </CommandEmpty>
              <CommandGroup>
                {filteredCustomers.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={customer.id}
                    onSelect={() => handleSelect(customer.id)}
                    className="flex flex-col items-start py-3"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex flex-col">
                        <span className="font-medium">{customer.full_name}</span>
                        <div className="flex gap-4 text-xs text-slate-500">
                          {customer.phone && <span>📞 {customer.phone}</span>}
                          {customer.email && <span>✉️ {customer.email}</span>}
                        </div>
                      </div>
                      <Check
                        className={cn(
                          "ml-auto h-4 w-4",
                          selectedCustomerId === customer.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              {filteredCustomers.length > 0 && (
                <div className="border-t p-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNewCustomer}
                    className="w-full text-blue-600 border-blue-300 hover:bg-blue-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Customer
                  </Button>
                </div>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
