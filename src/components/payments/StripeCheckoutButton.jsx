import React, { useState } from 'react';
import { getOfferings, makePurchase } from '../../services/revenuecat';
import Button from '../ui/Button';
import { STRIPE_PRODUCTS } from '../../config/stripe';
import { startStripeCheckout } from '../../services/checkoutClient';

const StripeCheckoutButton = ({
    productKey,
    variant = 'default',
    size = 'lg',
    fullWidth = false,
    className = '',
    children,
    onBeforeCheckout,
}) => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const product = STRIPE_PRODUCTS[productKey];

    const handleCheckout = async () => {
        if (!product && !productKey) {
            setError('Product not found');
            return;
        }

        // --- APP STORE COMPLIANCE CHECK ---
        const cap = window.Capacitor;
        if (cap && cap.isNativePlatform()) {
            setIsLoading(true);
            try {
                const packages = await getOfferings();
                if (packages && packages.length > 0) {
                    const selected = packages.find(p => p.identifier === productKey) || packages[0];
                    const result = await makePurchase(selected);
                    if (result) {
                        setIsLoading(false);
                        return;
                    }
                }
                setError("Unable to connect to Store In-App Purchases. Please check your network and try again.");
            } catch (err) {
                console.error("Mobile in-app purchase error:", err);
                setError("In-App Purchase could not be completed.");
            } finally {
                setIsLoading(false);
            }
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            if (onBeforeCheckout) {
                await onBeforeCheckout();
            }
            await startStripeCheckout({ productKey });
        } catch (err) {
            console.error('Checkout error:', err);
            setError(err.message || 'An error occurred during checkout');
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full">
            <Button
                variant={variant}
                size={size}
                fullWidth={fullWidth}
                className={className}
                onClick={handleCheckout}
                loading={isLoading}
                disabled={isLoading}
            >
                {children || `Buy ${product?.name || 'Product'}`}
            </Button>

            {error && (
                <p className="text-error text-sm mt-2 text-center">{error}</p>
            )}
        </div>
    );
};

export default StripeCheckoutButton;
