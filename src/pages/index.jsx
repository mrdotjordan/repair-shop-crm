import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import MyWork from "./MyWork";

import Repairs from "./Repairs";

import Customers from "./Customers";

import Inventory from "./Inventory";

import Invoices from "./Invoices";

import InvoiceDetails from "./InvoiceDetails";

import Settings from "./Settings";

import Users from "./Users";

import Reports from "./Reports";

import PurchaseOrders from "./PurchaseOrders";

import TicketDetails from "./TicketDetails";

import ReassignmentRequests from "./ReassignmentRequests";

import Assets from "./Assets";

import Intake from "./Intake";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import Login from './login/Login';

const PAGES = {
    
    Dashboard: Dashboard,
    
    MyWork: MyWork,
    
    Repairs: Repairs,
    
    Customers: Customers,
    
    Inventory: Inventory,
    
    Invoices: Invoices,
    
    InvoiceDetails: InvoiceDetails,
    
    Settings: Settings,
    
    Users: Users,
    
    Reports: Reports,
    
    PurchaseOrders: PurchaseOrders,
    
    TicketDetails: TicketDetails,
    
    ReassignmentRequests: ReassignmentRequests,
    
    Assets: Assets,
    
    Intake: Intake,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    
    if (!token) {
        return <Login />
    }

    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/MyWork" element={<MyWork />} />
                
                <Route path="/Repairs" element={<Repairs />} />
                
                <Route path="/Customers" element={<Customers />} />
                
                <Route path="/Inventory" element={<Inventory />} />
                
                <Route path="/Invoices" element={<Invoices />} />
                
                <Route path="/InvoiceDetails" element={<InvoiceDetails />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Users" element={<Users />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/PurchaseOrders" element={<PurchaseOrders />} />
                
                <Route path="/TicketDetails" element={<TicketDetails />} />
                
                <Route path="/ReassignmentRequests" element={<ReassignmentRequests />} />
                
                <Route path="/Assets" element={<Assets />} />
                
                <Route path="/Intake" element={<Intake />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}