<?php

return [
    // GST state code of the business issuing invoices (24 = Gujarat).
    'business_state_code' => env('BUSINESS_STATE_CODE', '24'),
    'business_name' => env('BUSINESS_NAME', 'StockBill Demo Traders'),
    'business_gstin' => env('BUSINESS_GSTIN', ''),
    'invoice_prefix' => env('INVOICE_PREFIX', 'INV'),
];
