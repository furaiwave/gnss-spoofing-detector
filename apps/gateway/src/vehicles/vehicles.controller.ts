import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { Vehicle, VehicleStatus } from '@gnss-detector/shared';

@ApiTags('vehicles')
@Controller('vehicles')
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all vehicles' })
  @ApiResponse({ status: 200, description: 'List of all vehicles' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['online', 'offline', 'warning', 'danger', 'unknown'],
  })
  async getAllVehicles(@Query('status') status?: VehicleStatus): Promise<Vehicle[]> {
    if (status) {
      return this.vehiclesService.getVehiclesByStatus(status);
    }
    return this.vehiclesService.getAllVehicles();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get vehicle statistics' })
  @ApiResponse({ status: 200, description: 'Vehicle statistics' })
  async getStats() {
    return this.vehiclesService.getVehicleStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle by ID' })
  @ApiResponse({ status: 200, description: 'Vehicle details' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async getVehicle(@Param('id') id: string): Promise<Vehicle | null> {
    const vehicle = this.vehiclesService.getVehicle(id);
    return vehicle || null;
  }

  @Get(':id/position')
  @ApiOperation({ summary: 'Get vehicle last known position' })
  @ApiResponse({ status: 200, description: 'Vehicle position' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async getVehiclePosition(@Param('id') id: string) {
    const vehicle = this.vehiclesService.getVehicle(id);
    if (!vehicle) return null;
    return vehicle.lastPosition || null;
  }

  @Get(':id/detection')
  @ApiOperation({ summary: 'Get vehicle last detection result' })
  @ApiResponse({ status: 200, description: 'Last detection result' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async getVehicleDetection(@Param('id') id: string) {
    const vehicle = this.vehiclesService.getVehicle(id);
    if (!vehicle) return null;
    return vehicle.lastDetection || null;
  }
}
