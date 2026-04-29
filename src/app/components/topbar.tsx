import { Search, Bell, Menu, MapPin } from 'lucide-react';

interface TopBarProps {
  onMenuClick?: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  return (
    <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 shrink-0 relative z-30">
      <div className="flex items-center gap-4 flex-1">
        {/* Mobile Menu Button */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 hover:bg-gray-50 rounded-xl transition-all"
        >
          <Menu className="w-6 h-6 text-[#1a1a5e]" />
        </button>

        <div className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-gray-50 rounded-2xl border border-transparent focus-within:border-primary/20 focus-within:bg-white transition-all w-full max-w-md group">
          <Search className="w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="Search patients, medicines, or records..."
            className="bg-transparent border-none focus:outline-none text-sm w-full font-medium"
          />
        </div>
        
        {/* Mobile Search Icon */}
        <button className="sm:hidden p-2 text-gray-400 hover:text-primary transition-colors">
          <Search className="w-6 h-6" />
        </button>
      </div>

      <div className="flex items-center gap-2 md:gap-6">
        <div className="flex items-center gap-1 md:gap-3">
          <button className="p-2.5 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-destructive rounded-full border-2 border-white"></span>
          </button>
        </div>
      </div>
    </header>
  );
}
