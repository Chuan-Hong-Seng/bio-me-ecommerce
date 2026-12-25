-- Marketing review: "USA formulation" and "Premium quality" can't be substantiated yet, so they come off every product.
UPDATE product
   SET certifications = array_remove(array_remove(certifications, 'USA formulation'), 'Premium quality'),
       updated_at = now()
 WHERE certifications && ARRAY['USA formulation', 'Premium quality'];
