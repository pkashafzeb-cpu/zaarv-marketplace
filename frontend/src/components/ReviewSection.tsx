"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { 
  Star, 
  Send, 
  AlertCircle, 
  ThumbsUp, 
  Edit3, 
  Trash2, 
  CheckCircle2,
  Clock
} from "lucide-react";

interface ReviewSectionProps {
  productId: string;
}

export default function ReviewSection({ productId }: ReviewSectionProps) {
  const { isAuthenticated, user } = useAuthStore();
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [loading, setLoading] = useState(true);
  const [eligibility, setEligibility] = useState<{
    canReview: boolean;
    hasPurchased: boolean;
    hasReviewed: boolean;
    existingReview?: any;
  } | null>(null);

  // Form states
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    fetchReviews();
    if (isAuthenticated) {
      checkEligibility();
    }
  }, [productId, sortBy, isAuthenticated]);

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/catalog/products/${productId}/reviews?sortBy=${sortBy}`);
      if (res.data.success) {
        setReviews(res.data.data);
        setSummary(res.data.summary || { averageRating: 0, totalReviews: 0 });
      }
    } catch (err) {
      console.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  const checkEligibility = async () => {
    try {
      const res = await api.get(`/catalog/products/${productId}/review-eligibility`);
      if (res.data.success) {
        setEligibility(res.data);
        if (res.data.existingReview) {
          setRating(res.data.existingReview.rating);
          setText(res.data.existingReview.text || "");
          setEditingReviewId(res.data.existingReview.id);
        }
      }
    } catch (err) {
      // Non-customer roles or unauthenticated
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setError("Please select a valid star rating (1-5).");
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (isEditing && editingReviewId) {
        const res = await api.put(`/catalog/reviews/${editingReviewId}`, { rating, text });
        if (res.data.success) {
          setSuccess("Your review has been updated!");
          setIsEditing(false);
        }
      } else {
        const res = await api.post(`/catalog/products/${productId}/reviews`, { rating, text });
        if (res.data.success) {
          setSuccess("Thank you! Your verified purchase review has been submitted.");
          setEligibility(prev => prev ? { ...prev, hasReviewed: true, canReview: false } : null);
          setEditingReviewId(res.data.data.id);
        }
      }
      fetchReviews();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete your review?")) return;
    try {
      const res = await api.delete(`/catalog/reviews/${reviewId}`);
      if (res.data.success) {
        setSuccess("Review deleted.");
        setIsEditing(false);
        setText("");
        setRating(5);
        setEditingReviewId(null);
        if (eligibility) {
          setEligibility({ ...eligibility, hasReviewed: false, canReview: true });
        }
        fetchReviews();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete review.");
    }
  };

  const handleHelpful = async (reviewId: string) => {
    try {
      const res = await api.post(`/catalog/reviews/${reviewId}/helpful`);
      if (res.data.success) {
        setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, helpfulCount: res.data.helpfulCount } : r));
      }
    } catch (err) {
      console.error("Failed to mark review helpful");
    }
  };

  return (
    <div className="mt-14 max-w-7xl mx-auto font-sans text-gray-900 border-t border-gray-100 pt-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            Ratings & Reviews
            {summary.averageRating > 0 && (
              <span className="text-lg font-bold text-amber-500 flex items-center">
                <Star className="w-5 h-5 fill-amber-400 mr-1" />
                {summary.averageRating.toFixed(1)} / 5.0
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            {summary.totalReviews} verified customer review{summary.totalReviews !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Sort reviews */}
        {reviews.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Sort reviews:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs border border-gray-200 rounded-sm py-1.5 px-3 bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
            >
              <option value="newest">Most Recent</option>
              <option value="highest_rated">Highest Rated</option>
              <option value="lowest_rated">Lowest Rated</option>
              <option value="most_helpful">Most Helpful</option>
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Review Submission Card */}
        <div className="lg:col-span-1">
          <div className="bg-white p-5 rounded-sm border border-gray-100 shadow-xs">
            <h3 className="text-sm font-bold text-gray-900 mb-3">
              {isEditing ? "Edit Your Review" : "Write a Verified Review"}
            </h3>

            {!isAuthenticated ? (
              <div className="bg-gray-50 text-gray-600 rounded-sm p-4 text-xs leading-relaxed">
                <p>Only verified purchasers can submit reviews.</p>
                <Link href="/login" className="text-green-800 font-bold underline mt-2 inline-block">
                  Sign in to your account →
                </Link>
              </div>
            ) : eligibility && !eligibility.hasPurchased ? (
              <div className="bg-amber-50 text-amber-900 rounded-sm p-4 text-xs border border-amber-200 leading-relaxed">
                <p className="font-bold">Verified Purchase Required</p>
                <p className="mt-1 text-amber-800">
                  Reviews are strictly reserved for customers who have purchased this product to ensure authentic community ratings.
                </p>
              </div>
            ) : eligibility && eligibility.hasReviewed && !isEditing ? (
              <div className="bg-green-50 text-green-900 rounded-sm p-4 text-xs border border-green-200 space-y-2">
                <p className="font-bold flex items-center">
                  <CheckCircle2 className="w-4 h-4 mr-1.5 text-green-700" /> You reviewed this item
                </p>
                <p className="text-green-800">
                  Thank you for helping other buyers! You can edit or remove your review at any time.
                </p>
                <div className="pt-2 flex items-center gap-2">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center text-xs font-bold text-green-800 hover:text-green-900 bg-white border border-green-300 px-3 py-1.5 rounded-sm shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit Review
                  </button>
                  {editingReviewId && (
                    <button
                      onClick={() => handleDeleteReview(editingReviewId)}
                      className="inline-flex items-center text-xs font-semibold text-red-600 hover:text-red-700 px-2 py-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                {error && (
                  <div className="bg-red-50 text-red-600 p-2.5 rounded-sm text-xs flex items-center">
                    <AlertCircle className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" /> {error}
                  </div>
                )}
                {success && (
                  <div className="bg-green-50 text-green-800 p-2.5 rounded-sm text-xs flex items-center">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 flex-shrink-0 text-green-600" /> {success}
                  </div>
                )}

                {/* Star rating selector */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Your Rating *</label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star className={`w-6 h-6 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300"
                        }`} />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-gray-500 ml-2">({rating} of 5)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Written Review</label>
                  <textarea
                    rows={4}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Share what you liked, sizing, sound, or durability..."
                    className="w-full text-xs border border-gray-200 rounded-sm p-3 focus:outline-none focus:ring-1 focus:ring-green-800 bg-gray-50 focus:bg-white resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-2 border border-gray-200 text-gray-600 rounded-sm text-xs font-semibold hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 px-4 bg-green-800 hover:bg-green-900 text-white rounded-sm text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    {submitting ? "Submitting..." : isEditing ? "Save Changes" : "Submit Review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Reviews List */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="bg-white p-12 text-center rounded-sm border border-gray-100">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800 mx-auto"></div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-sm border border-gray-100 shadow-xs">
              <Star className="w-10 h-10 text-gray-200 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-gray-900">No reviews yet</h4>
              <p className="text-xs text-gray-400 mt-1">Be the first verified buyer to leave feedback on this item!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="bg-white p-5 rounded-sm border border-gray-100 shadow-xs">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-gray-900">
                        {r.user?.firstName || "Verified Buyer"}
                      </span>
                      <span className="text-[10px] text-green-700 font-bold bg-green-50 px-1.5 py-0.5 rounded border border-green-200">
                        Verified Purchase
                      </span>
                    </div>

                    <span className="text-[11px] text-gray-400 flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {r.text && (
                    <p className="text-xs text-gray-700 leading-relaxed mb-3">
                      {r.text}
                    </p>
                  )}

                  {r.photoUrl && (
                    <div className="mb-3 w-20 h-20 rounded-sm overflow-hidden bg-gray-100 border border-gray-200">
                      <img src={r.photoUrl} alt="Review attachment" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-gray-50 text-[11px] text-gray-400">
                    <button
                      onClick={() => handleHelpful(r.id)}
                      className="inline-flex items-center gap-1 hover:text-green-800 transition-colors"
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>Helpful ({r.helpfulCount || 0})</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
