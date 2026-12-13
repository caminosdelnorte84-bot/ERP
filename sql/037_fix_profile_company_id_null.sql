-- Fix NULL company_id for the admin user
-- User ID: 0bb1f58e-9b57-4080-bea7-ec2e3823c0c5
-- Company ID: 8f615875-b27b-48c8-bc01-f9899e745a51

UPDATE public.profiles
SET company_id = '8f615875-b27b-48c8-bc01-f9899e745a51'
WHERE id = '0bb1f58e-9b57-4080-bea7-ec2e3823c0c5';
