import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

const CustomStar = ({ filled, onClick, className }: { filled: boolean; onClick: () => void; className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 20 20" 
    fill="currentColor" 
    className={`w-5 h-5 cursor-pointer ${filled ? 'text-foreground' : 'text-muted-foreground/30'} ${className}`}
    onClick={onClick}
  >
    <path 
      fillRule="evenodd" 
      d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" 
      clipRule="evenodd" 
    />
  </svg>
);

interface ReviewProductProps {
  productId: string;
  onReviewSubmitted?: () => void;
}

const ReviewProduct = ({ productId, onReviewSubmitted }: ReviewProductProps) => {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const submitReview = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to leave a review.", variant: "destructive" });
      return;
    }
    if (rating === 0 || !review.trim() || !reviewerName.trim()) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from("reviews").insert({
        product_id: productId,
        user_id: user.id,
        reviewer_name: reviewerName.trim(),
        rating,
        review_text: review.trim(),
        is_approved: false,
      });
      if (error) throw error;
      toast({ title: "Review submitted!", description: "Your review will appear after approval." });
      setIsOpen(false);
      setRating(0);
      setReview("");
      setReviewerName("");
      onReviewSubmitted?.();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="w-full h-12 font-light rounded-none border-foreground text-foreground hover:bg-foreground hover:text-background"
        >
          {user ? "Write a Review" : "Sign in to Review"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md !rounded-none">
        <DialogHeader>
          <DialogTitle className="font-light text-xl">Write a Review</DialogTitle>
        </DialogHeader>
        {!user ? (
          <p className="text-sm text-muted-foreground">Please sign in to leave a review.</p>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              <Label className="text-sm font-light text-foreground">Your Name</Label>
              <Input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Display name"
                className="rounded-none font-light"
                maxLength={50}
              />
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-light text-foreground">Rating</Label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <CustomStar key={star} filled={star <= rating} onClick={() => setRating(star)} />
                ))}
              </div>
            </div>
            
            <div className="space-y-3">
              <Label className="text-sm font-light text-foreground">Your Review</Label>
              <Textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Share your experience with this product..."
                className="min-h-24 resize-none rounded-none font-light"
                maxLength={1000}
              />
            </div>
            
            <Button 
              onClick={submitReview}
              disabled={rating === 0 || !review.trim() || !reviewerName.trim() || submitting}
              className="w-full h-12 bg-foreground text-background hover:bg-foreground/90 font-light rounded-none"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
            <p className="text-xs text-muted-foreground text-center">Reviews are published after approval.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReviewProduct;
