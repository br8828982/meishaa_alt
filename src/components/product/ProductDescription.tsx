import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReviewProduct from "./ReviewProduct";
import { supabase } from "@/integrations/supabase/client";

const CustomStar = ({ filled, className }: { filled: boolean; className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 20 20" 
    fill="currentColor" 
    className={`w-3 h-3 ${filled ? 'text-foreground' : 'text-muted-foreground/30'} ${className}`}
  >
    <path 
      fillRule="evenodd" 
      d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" 
      clipRule="evenodd" 
    />
  </svg>
);

interface Review {
  id: string;
  reviewer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
}

interface ProductDescriptionProps {
  description?: string | null;
  productId?: string;
  material?: string | null;
  dimensions?: string | null;
  weight?: string | null;
}

const ProductDescription = ({ description, productId, material, dimensions, weight }: ProductDescriptionProps) => {
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCareOpen, setIsCareOpen] = useState(false);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState(0);

  const fetchReviews = async () => {
    if (!productId) return;
    const { data } = await supabase
      .from("reviews")
      .select("id, reviewer_name, rating, review_text, created_at")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false });
    if (data) {
      setReviews(data);
      if (data.length > 0) {
        setAvgRating(data.reduce((sum, r) => sum + r.rating, 0) / data.length);
      }
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  return (
    <div className="space-y-0 mt-8 border-t border-border">
      {/* Description */}
      <div className="border-b border-border">
        <Button variant="ghost" onClick={() => setIsDescriptionOpen(!isDescriptionOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none">
          <span>Description</span>
          {isDescriptionOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        {isDescriptionOpen && (
          <div className="pb-6 space-y-4">
            <p className="text-sm font-light text-muted-foreground leading-relaxed">
              {description || "Meticulously crafted with premium materials and attention to detail."}
            </p>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="border-b border-border">
        <Button variant="ghost" onClick={() => setIsDetailsOpen(!isDetailsOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none">
          <span>Product Details</span>
          {isDetailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        {isDetailsOpen && (
          <div className="pb-6 space-y-3">
            {material && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Material</span>
                <span className="text-sm font-light text-foreground">{material}</span>
              </div>
            )}
            {dimensions && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Dimensions</span>
                <span className="text-sm font-light text-foreground">{dimensions}</span>
              </div>
            )}
            {weight && (
              <div className="flex justify-between">
                <span className="text-sm font-light text-muted-foreground">Weight</span>
                <span className="text-sm font-light text-foreground">{weight}</span>
              </div>
            )}
            {!material && !dimensions && !weight && (
              <p className="text-sm font-light text-muted-foreground">No additional details available.</p>
            )}
          </div>
        )}
      </div>

      {/* Care Instructions */}
      <div className="border-b border-border">
        <Button variant="ghost" onClick={() => setIsCareOpen(!isCareOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none">
          <span>Care & Cleaning</span>
          {isCareOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        {isCareOpen && (
          <div className="pb-6 space-y-4">
            <ul className="space-y-2">
              <li className="text-sm font-light text-muted-foreground">• Clean with a soft, dry cloth after each wear</li>
              <li className="text-sm font-light text-muted-foreground">• Avoid contact with perfumes, lotions, and cleaning products</li>
              <li className="text-sm font-light text-muted-foreground">• Store in the provided jewelry pouch when not wearing</li>
              <li className="text-sm font-light text-muted-foreground">• Remove before swimming, exercising, or showering</li>
            </ul>
          </div>
        )}
      </div>

      {/* Customer Reviews */}
      <div className="border-b border-border lg:mb-16">
        <Button variant="ghost" onClick={() => setIsReviewsOpen(!isReviewsOpen)}
          className="w-full h-14 px-0 justify-between hover:bg-transparent font-light rounded-none">
          <div className="flex items-center gap-3">
            <span>Customer Reviews</span>
            {reviews.length > 0 && (
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <CustomStar key={star} filled={star <= Math.round(avgRating)} />
                ))}
                <span className="text-sm font-light text-muted-foreground ml-1">
                  {avgRating.toFixed(1)} ({reviews.length})
                </span>
              </div>
            )}
            {reviews.length === 0 && (
              <span className="text-xs text-muted-foreground">No reviews yet</span>
            )}
          </div>
          {isReviewsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
        {isReviewsOpen && (
          <div className="pb-6 space-y-6">
            {productId && <ReviewProduct productId={productId} onReviewSubmitted={fetchReviews} />}

            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Be the first to review this product.</p>
            ) : (
              <div className="space-y-6">
                {reviews.map((r) => (
                  <div key={r.id} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <CustomStar key={star} filled={star <= r.rating} />
                        ))}
                      </div>
                      <span className="text-sm font-light text-muted-foreground">{r.reviewer_name}</span>
                      <span className="text-xs text-muted-foreground/60">
                        {new Date(r.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm font-light text-muted-foreground leading-relaxed">
                      "{r.review_text}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDescription;
