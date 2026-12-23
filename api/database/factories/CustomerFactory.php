<?php

namespace Database\Factories;

use App\Models\Customer;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Customer>
 */
class CustomerFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'phone' => fake()->numerify('98########'),
            'email' => fake()->unique()->safeEmail(),
            'gstin' => null,
            'state_code' => '24',
            'address' => fake()->address(),
        ];
    }

    public function outOfState(string $stateCode = '27'): static
    {
        return $this->state(fn () => ['state_code' => $stateCode]);
    }
}
