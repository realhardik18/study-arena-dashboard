import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Search, Filter, Calendar, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const TabbedTables = () => {
  const [activeTab, setActiveTab] = useState('hire');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterField, setFilterField] = useState('all');
  const [dateFilter, setDateFilter] = useState(null);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Data states
  const [hireData, setHireData] = useState([]);
  const [applyData, setApplyData] = useState([]);
  const [contactData, setContactData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const tabs = [
    { id: 'hire', label: 'Hire a Tutor' },
    { id: 'apply', label: 'Apply as a Tutor' },
    { id: 'feedback', label: 'Contact Us' },
  ];

  // Fetch data for the active tab
  const fetchData = async (tabId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/fetch?formType=${tabId}`);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch data');
      }
      
      if (result.success && result.data) {
        // Format the date fields
        const formattedData = result.data.map(item => ({
          ...item,
          dateAdded: new Date(item.dateAdded)
        }));
        
        switch (tabId) {
          case 'hire':
            setHireData(formattedData);
            break;
          case 'apply':
            setApplyData(formattedData);
            break;
          case 'feedback':
            setContactData(formattedData);
            break;
        }
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(`Failed to load data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when the active tab changes
  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab]);

  // Function to convert data to CSV format
  const convertToCSV = (data, headers) => {
    const headerRow = headers.join(',');
    const rows = data.map(item => 
      headers.map(header => {
        if (header === 'dateAdded') {
          return JSON.stringify(format(new Date(item[header]), 'PPP p'));
        }
        return JSON.stringify(item[header] || '');
      }).join(',')
    );
    return [headerRow, ...rows].join('\n');
  };

  // Function to download CSV
  const downloadCSV = (data, headers, filename) => {
    const csvContent = convertToCSV(data, headers);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Function to filter and search data
  const filterData = (data) => {
    return data.filter(item => {
      // Date filter
      if (dateFilter && new Date(item.dateAdded).toDateString() !== dateFilter.toDateString()) {
        return false;
      }
      
      // Text search
      if (!searchTerm) return true;
      
      if (filterField === 'all') {
        return Object.entries(item).some(([key, value]) => {
          if (key === '_id') return false; // Skip _id field
          if (key === 'dateAdded') {
            return format(new Date(value), 'PPP').toLowerCase().includes(searchTerm.toLowerCase());
          }
          return String(value).toLowerCase().includes(searchTerm.toLowerCase());
        });
      } else if (filterField === 'dateAdded') {
        return format(new Date(item.dateAdded), 'PPP').toLowerCase().includes(searchTerm.toLowerCase());
      } else {
        return String(item[filterField] || '').toLowerCase().includes(searchTerm.toLowerCase());
      }
    });
  };

  // Get current table data based on pagination
  const getCurrentTableData = (data) => {
    const filteredData = filterData(data);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return {
      currentItems: filteredData.slice(indexOfFirstItem, indexOfLastItem),
      totalItems: filteredData.length
    };
  };

  // Function to get pagination controls
  const getPaginationControls = (totalItems) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    
    // Reset to page 1 if current page is beyond total pages
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
    
    return (
      <Pagination className="mt-4">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"} 
            />
          </PaginationItem>
          
          {Array.from({ length: totalPages }).map((_, index) => {
            const pageNumber = index + 1;
            // Show only current page, first, last, and adjacent pages
            if (
              pageNumber === 1 || 
              pageNumber === totalPages || 
              (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
            ) {
              return (
                <PaginationItem key={pageNumber}>
                  <PaginationLink 
                    isActive={pageNumber === currentPage}
                    onClick={() => setCurrentPage(pageNumber)}
                  >
                    {pageNumber}
                  </PaginationLink>
                </PaginationItem>
              );
            } else if (
              (pageNumber === currentPage - 2 && currentPage > 3) || 
              (pageNumber === currentPage + 2 && currentPage < totalPages - 2)
            ) {
              return <PaginationEllipsis key={pageNumber} />;
            }
            return null;
          })}
          
          <PaginationItem>
            <PaginationNext 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className={currentPage === totalPages || totalPages === 0 ? "pointer-events-none opacity-50" : "cursor-pointer"} 
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  };

  // Get field options for the current active tab
  const getFilterFields = () => {
    const commonFields = [
      { value: 'all', label: 'All Fields' },
      { value: 'name', label: 'Name' },
      { value: 'email', label: 'Email' },
      { value: 'phone', label: 'Phone' },
      { value: 'dateAdded', label: 'Date Added' },
    ];
    
    switch (activeTab) {
      case 'hire':
        return [
          ...commonFields,
          { value: 'subject', label: 'Subject' },
          { value: 'class', label: 'Class' },
          { value: 'board', label: 'Board' },
          { value: 'genderPref', label: 'Gender Preference' },
          { value: 'experienceReq', label: 'Experience Required' },
          { value: 'qualificationPref', label: 'Qualification Preference' },
          { value: 'availability', label: 'Availability' },
        ];
      case 'apply':
        return [
          ...commonFields,
          { value: 'subjects', label: 'Subjects' },
          { value: 'experience', label: 'Experience' },
          { value: 'qualifications', label: 'Qualifications' },
          { value: 'preferences', label: 'Preferences' },
        ];
      case 'feedback':
        return [
          ...commonFields,
          { value: 'message', label: 'Message' },
        ];
      default:
        return commonFields;
    }
  };

  // Reset search and filter when changing tabs
  const handleTabChange = (value) => {
    setActiveTab(value);
    setSearchTerm('');
    setFilterField('all');
    setDateFilter(null);
    setCurrentPage(1);
  };

  // Get table titles
  const getTableTitle = () => {
    switch (activeTab) {
      case 'hire':
        return 'Tutor Hiring Requests';
      case 'apply':
        return 'Tutor Applications';
      case 'feedback':
        return 'Contact Messages';
      default:
        return '';
    }
  };

  // Get current data for the active tab
  const getActiveData = () => {
    switch (activeTab) {
      case 'hire':
        return getCurrentTableData(hireData);
      case 'apply':
        return getCurrentTableData(applyData);
      case 'feedback':
        return getCurrentTableData(contactData);
      default:
        return { currentItems: [], totalItems: 0 };
    }
  };

  const { currentItems, totalItems } = getActiveData();

  // Get CSV export headers based on active tab
  const getExportHeaders = () => {
    const commonHeaders = ['name', 'email', 'phone', 'dateAdded'];
    
    switch (activeTab) {
      case 'hire':
        return [...commonHeaders, 'subject', 'class', 'board', 'genderPref', 'experienceReq', 'qualificationPref', 'availability'];
      case 'apply':
        return [...commonHeaders, 'subjects', 'experience', 'qualifications', 'preferences'];
      case 'feedback':
        return [...commonHeaders, 'message'];
      default:
        return commonHeaders;
    }
  };
  
  // Get data for export based on active tab
  const getDataForExport = () => {
    switch (activeTab) {
      case 'hire':
        return hireData;
      case 'apply':
        return applyData;
      case 'feedback':
        return contactData;
      default:
        return [];
    }
  };
  
  // Get filename for export based on active tab
  const getExportFilename = () => {
    const date = format(new Date(), 'yyyy-MM-dd');
    switch (activeTab) {
      case 'hire':
        return `hire_tutor_requests_${date}.csv`;
      case 'apply':
        return `tutor_applications_${date}.csv`;
      case 'feedback':
        return `contact_messages_${date}.csv`;
      default:
        return `export_${date}.csv`;
    }
  };

  // Render loading state
  const renderLoading = () => (
    <div className="flex justify-center items-center py-8">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <span className="ml-2">Loading data...</span>
    </div>
  );

  // Render error state
  const renderError = () => (
    <Alert variant="destructive" className="my-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );

  return (
    <Card className="mx-auto mt-6 max-w-full lg:max-w-7xl">
      <CardHeader className="space-y-1 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <CardTitle className="text-xl font-bold">{getTableTitle()}</CardTitle>
          <div className="text-sm text-muted-foreground">
            {totalItems} total entries
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6">
        {/* Search, Filter, and Export Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1); // Reset to first page on search
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={filterField} onValueChange={(value) => {
              setFilterField(value);
              setCurrentPage(1); // Reset to first page on filter change
            }}>
              <SelectTrigger className="w-[140px] sm:w-[180px]">
                <SelectValue placeholder="Filter by..." />
              </SelectTrigger>
              <SelectContent>
                {getFilterFields().map(field => (
                  <SelectItem key={field.value} value={field.value}>
                    {field.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-[140px] sm:w-[180px] justify-start text-left font-normal ${!dateFilter ? "text-muted-foreground" : ""}`}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateFilter ? format(dateFilter, "PPP") : "Filter by date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={dateFilter}
                  onSelect={(date) => {
                    setDateFilter(date);
                    setCurrentPage(1); // Reset to first page on date filter
                  }}
                  initialFocus
                />
                {dateFilter && (
                  <div className="p-3 border-t border-border">
                    <Button
                      variant="ghost"
                      className="w-full justify-center"
                      onClick={() => setDateFilter(null)}
                    >
                      Clear date
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
          <Button 
            variant="outline" 
            onClick={() => downloadCSV(getDataForExport(), getExportHeaders(), getExportFilename())}
            className="flex items-center gap-1 whitespace-nowrap"
            disabled={loading || error || getDataForExport().length === 0}
          >
            <Download size={16} />
            Export CSV
          </Button>
        </div>

        <Tabs defaultValue="hire" value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid grid-cols-3 mb-6">
            {tabs.map(tab => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          
          {error && renderError()}
          
          <TabsContent value="hire" className="mt-4">
            {loading ? renderLoading() : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Board</TableHead>
                      <TableHead>Gender Preference</TableHead>
                      <TableHead>Experience Required</TableHead>
                      <TableHead>Qualification Preference</TableHead>
                      <TableHead>Availability</TableHead>
                      <TableHead>Date Added</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentItems.length > 0 ? (
                      currentItems.map((entry, index) => (
                        <TableRow key={entry._id || index}>
                          <TableCell className="font-medium">{entry.name}</TableCell>
                          <TableCell>{entry.email}</TableCell>
                          <TableCell>{entry.phone}</TableCell>
                          <TableCell>{entry.subject}</TableCell>
                          <TableCell>{entry.class}</TableCell>
                          <TableCell>{entry.board}</TableCell>
                          <TableCell>{entry.genderPref}</TableCell>
                          <TableCell>{entry.experienceReq}</TableCell>
                          <TableCell>{entry.qualificationPref}</TableCell>
                          <TableCell>{entry.availability}</TableCell>
                          <TableCell>{format(new Date(entry.dateAdded), 'PPP')}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-6">No results found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            {!loading && getPaginationControls(totalItems)}
          </TabsContent>
          
          <TabsContent value="apply" className="mt-4">
            {loading ? renderLoading() : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Subjects</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Qualifications</TableHead>
                      <TableHead>Preferences</TableHead>
                      <TableHead>Date Added</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentItems.length > 0 ? (
                      currentItems.map((entry, index) => (
                        <TableRow key={entry._id || index}>
                          <TableCell className="font-medium">{entry.name}</TableCell>
                          <TableCell>{entry.email}</TableCell>
                          <TableCell>{entry.phone}</TableCell>
                          <TableCell>{entry.subjects}</TableCell>
                          <TableCell>{entry.experience}</TableCell>
                          <TableCell className="max-w-[120px] truncate" title={entry.qualifications}>{entry.qualifications}</TableCell>
                          <TableCell className="max-w-[120px] truncate" title={entry.preferences}>{entry.preferences}</TableCell>
                          <TableCell>{format(new Date(entry.dateAdded), 'PPP')}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-6">No results found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            {!loading && getPaginationControls(totalItems)}
          </TabsContent>
          
          <TabsContent value="feedback" className="mt-4">
            {loading ? renderLoading() : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Date Added</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentItems.length > 0 ? (
                      currentItems.map((entry, index) => (
                        <TableRow key={entry._id || index}>
                          <TableCell className="font-medium">{entry.name}</TableCell>
                          <TableCell>{entry.email}</TableCell>
                          <TableCell>{entry.phone}</TableCell>
                          <TableCell className="max-w-[300px]">
                            <div className="truncate" title={entry.message}>{entry.message}</div>
                          </TableCell>
                          <TableCell>{format(new Date(entry.dateAdded), 'PPP')}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-6">No results found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            {!loading && getPaginationControls(totalItems)}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default TabbedTables;
