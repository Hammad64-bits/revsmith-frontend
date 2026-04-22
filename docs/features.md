for addition of feature based gating into the web app / UI

    src/app/utils/featureAccess.ts

        - Interface FeatureAccessResult is where you add the 'ability'  ( function ) to check a feature can be accessed or not.
        - The returned value requires the ability  with the output of the comparator between said feature's capacity and consumption
    
    src/app/utils/pricing-tables.ts
        - Add new feature's name into the interface for properties
        - Add the pricing table id for a feature,( create the pricing table from stripe dashboard ) 
    

    src/app/utils/subscription-check.tsx
        - Add feature name into the if block to check which feature's access is required.

for addition into the 'backend' 
        - edgefunction for 'payments-webhook'  would need the new feature added into the 'updated capacity'
        - plans.ts will need to be updated.
        - triggers for consumption will need to be updated.
