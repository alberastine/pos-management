import React, { useEffect, useState } from 'react';
import { orderService } from '../backend/services/orderService';
import { DashboardStats } from '../types';
import { formatCurrency } from '../utils/formatCurrency';
import { DollarSign, ShoppingBag, AlertTriangle, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // 1. Fetch Summary Stats
      const statsData = await orderService.getStats();
      setStats({
          ...statsData,
          inventoryValue: 0 // Would require iterating all inventory * price
      });

      // 2. Fetch Chart Data (Last 7 Days)
      const recentOrders = await orderService.getRecentOrders(7);
      const processedChart = processChartData(recentOrders || []);
      setChartData(processedChart);

    } catch (error) {
      console.error("Dashboard data load failed:", error);
    } finally {
      setLoading(false);
    }
  };

  // Helper to aggregate sales by day of week
  const processChartData = (orders: any[]) => {
    const dataMap = new Map<string, number>();
    const today = new Date();

    // 1. Initialize last 7 days with 0 to ensure continuous x-axis
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const key = d.toLocaleDateString('en-US', { weekday: 'short' });
      dataMap.set(key, 0);
    }

    // 2. Sum up totals
    orders.forEach(order => {
      // Parse UTC date string to local date
      const d = new Date(order.created_at);
      const key = d.toLocaleDateString('en-US', { weekday: 'short' });
      
      if (dataMap.has(key)) {
        dataMap.set(key, (dataMap.get(key) || 0) + order.total_amount);
      }
    });

    // 3. Convert Map to Array for Recharts
    return Array.from(dataMap).map(([name, sales]) => ({ name, sales }));
  };

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4">
      <div className={`p-4 rounded-full ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-gray-500 text-sm font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mr-2"></div>
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Revenue" 
          value={formatCurrency(stats?.totalRevenue || 0)} 
          icon={DollarSign} 
          color="bg-green-500" 
        />
        <StatCard 
          title="Total Orders" 
          value={stats?.totalOrders || 0} 
          icon={ShoppingBag} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="Low Stock Alerts" 
          value={stats?.lowStockCount || 0} 
          icon={AlertTriangle} 
          color="bg-red-500" 
        />
      </div>

      {/* Flex column ensures the ResponsiveContainer has a calculateable height parent */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-96 flex flex-col">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center flex-shrink-0">
            <TrendingUp size={20} className="mr-2 text-indigo-600"/> 
            Sales Overview (Last 7 Days)
        </h2>
        <div className="flex-1 min-h-0 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                <Tooltip 
                   formatter={(value: number) => [formatCurrency(value), 'Sales']}
                   cursor={{ fill: '#f3f4f6' }}
                />
                <Bar dataKey="sales" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={50} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              No sales data available for the last 7 days.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;