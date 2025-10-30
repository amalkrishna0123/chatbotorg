import React from 'react';
import { Package, Zap, DollarSign, Check, Sparkles, Award } from 'lucide-react';

const ProductDisplay = () => {
  const products = [
    { name: "Premium Plan", plan: "Monthly Subscription", price: "$29.99" },
    { name: "Business Pro", plan: "Annual License", price: "$299.99" },
    { name: "Starter Pack", plan: "Basic Features", price: "$9.99" },
    { name: "Enterprise", plan: "Unlimited Access", price: "$499.99" }
  ];

  const getIcon = (index) => {
    const icons = [Award, Sparkles, Zap, Package];
    const Icon = icons[index % icons.length];
    return <Icon className="w-4 h-4" />;
  };

  return (
    <div className="p-6 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#B99A4F]" />
          Available Products
        </h2>
        
        {products && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {products.map((p, i) => (
              <div
                key={i}
                className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-[#B99A4F] via-[#8B7355] to-[#1d375f] p-[1px] hover:scale-[1.02] transition-all duration-300"
                style={{
                  animation: `slideIn 0.4s ease-out ${i * 0.1}s both`
                }}
              >
                {/* Shimmer effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                
                {/* Card content */}
                <div className="relative bg-[#fff] backdrop-blur rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    {/* Icon */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-[#B99A4F] to-[#1d375f] flex items-center justify-center text-white shadow-lg">
                      {getIcon(i)}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-[#1d375f] truncate mb-1">
                        {p.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mb-2">
                        <Check className="w-3 h-3 text-[#B99A4F] flex-shrink-0" />
                        <span className="text-xs text-gray-400 truncate">{p.plan}</span>
                      </div>
                    </div>
                    
                    {/* Price badge */}
                    <div className="flex-shrink-0 bg-gradient-to-r from-[#B99A4F] to-[#1d375f] px-3 py-1.5 rounded-lg">
                      <div className="text-sm font-bold text-white whitespace-nowrap">{p.price} AED</div>
                    </div>
                  </div>
                  
                  {/* Bottom accent line */}
                  <div className="mt-3 h-0.5 bg-gradient-to-r from-[#B99A4F] via-[#8B7355] to-[#1d375f] rounded-full opacity-50 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};

export default ProductDisplay;