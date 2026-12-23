<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        return Customer::query()
            ->when($request->string('search')->toString(), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")->orWhere('gstin', 'like', "%{$s}%")))
            ->withCount('invoices')
            ->orderBy('name')
            ->paginate($request->integer('per_page', 20));
    }

    public function show(Customer $customer): Customer
    {
        return $customer->load(['invoices' => fn ($q) => $q->latest('invoice_date')->limit(20)]);
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(Customer::create($this->validated($request)), 201);
    }

    public function update(Request $request, Customer $customer): Customer
    {
        $customer->update($this->validated($request, true));

        return $customer;
    }

    public function destroy(Customer $customer): JsonResponse
    {
        if ($customer->invoices()->exists()) {
            return response()->json(['message' => 'Customers with invoices cannot be deleted.'], 422);
        }
        $customer->delete();

        return response()->json(['message' => 'Customer deleted']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:15'],
            'email' => ['nullable', 'email'],
            // 15-character GSTIN: 2-digit state code, PAN, entity number, Z, checksum
            'gstin' => ['nullable', 'regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/'],
            'state_code' => [$required, 'digits:2'],
            'address' => ['nullable', 'string', 'max:500'],
        ]);
    }
}
