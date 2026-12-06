"use client";
import { Mic2, School } from 'lucide-react';
import { motion } from 'framer-motion';
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

const SearchFilter = ({ className }: React.HTMLAttributes<HTMLDivElement>) => {
    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={`"bg-white rounded-xl shadow-lg overflow-hidden text-sm hover:shadow-xl transition-shadow" ${className}`}
            >
                <div className="max-w-3xl mx-auto p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Date Selector */}
                    <motion.div whileHover={{ scale: 1.02 }} className="relative">
                        <div className="flex items-center bg-white rounded-lg px-4 py-3 border-gray-200">
                            <input type='date' placeholder='Select Event Month' className="w-full appearance-none bg-transparent focus:outline-none" />
                        </div>
                    </motion.div>

                    {/* University Selector */}
                    <motion.div whileHover={{ scale: 1.02 }} className="relative">
                        <div className="flex items-center bg-white rounded-lg px-4 py-3 border-gray-200">
                            <School className="w-5 h-5 text-blue-600 mr-2" />
                            <Select>
                                <SelectTrigger className="w-full border-0 bg-transparent shadow-none focus:ring-0 px-0">
                                    <SelectValue placeholder='Select University' />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value='University of Mountain'>University of Mountain</SelectItem>
                                    <SelectItem value='Tech Valley Institute'>Tech Valley Institute</SelectItem>
                                    <SelectItem value='Metropolitan College'>Metropolitan College</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </motion.div>

                    {/* Event Type Selector */}
                    <motion.div whileHover={{ scale: 1.02 }} className="relative">
                        <div className="flex items-center bg-white rounded-lg px-4 py-3 border-gray-200">
                            <Mic2 className="w-5 h-5 text-pink-600 mr-2" />
                            <Select>
                                <SelectTrigger className="w-full border-0 bg-transparent shadow-none focus:ring-0 px-0">
                                    <SelectValue placeholder='Find Event Type' />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value='Music Event'>Music Event</SelectItem>
                                    <SelectItem value='Conference'>Conference</SelectItem>
                                    <SelectItem value='Workshop'>Workshop</SelectItem>
                                    <SelectItem value='Exhibition'>Exhibition</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </motion.div>

                    {/* Search Button */}
                    <motion.div
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className='flex justify-center'
                    >
                        <Button className="w-[70%] h-full text-sm bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg px-3 py-1 font-semibold hover:shadow-lg transition-all flex items-center justify-center">
                            Search Events
                        </Button>
                    </motion.div>
                </div>
            </motion.div>
        </>
    );
}
export default SearchFilter;